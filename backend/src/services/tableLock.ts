import { randomUUID } from "crypto";
import { redis } from "../redis/client";

// Prevents two guests from both completing a booking for the same table and
// time slot during a Friday-night rush. Flow:
//   1. Guest picks a table + slot -> acquireHold() takes a short-lived Redis
//      lock (SET NX PX) and returns a holdId.
//   2. Guest fills in details. If they abandon the flow, the lock auto-expires
//      and the table becomes bookable again — no orphaned "reserved forever"
//      state, and no need for a cleanup job.
//   3. On submit, the reservation route calls verifyHold() to confirm the
//      lock is still theirs (nobody else raced them) before writing to
//      Postgres/SQLite, then releaseHold() once the DB row exists.
//
// Availability checks (listHeldTablesForSlot) treat any actively-held table
// as unavailable, even though no DB row exists for it yet — that's the whole
// point: the DB alone can't stop a race between two concurrent bookings, but
// an atomic Redis SET NX can.

const HOLD_TTL_MS = 3 * 60 * 1000; // 3 minutes to complete checkout

// Local dev without Redis running: keep holds in this process instead, so
// reservations still work. Never used in production, where several API
// instances must share the same locks.
const memoryHolds = new Map<string, TableHold>();

function useMemory(): boolean {
  return process.env.NODE_ENV !== "production" && redis.status !== "ready";
}

function readMemoryHold(key: string): TableHold | undefined {
  const hold = memoryHolds.get(key);
  if (hold && hold.expiresAt <= Date.now()) {
    memoryHolds.delete(key);
    return undefined;
  }
  return hold;
}

function holdKey(tableId: string, slot: string): string {
  return `table-hold:${slot}:${tableId}`;
}

export interface TableHold {
  holdId: string;
  expiresAt: number;
}

export async function acquireHold(tableId: string, slot: string): Promise<TableHold | null> {
  const holdId = randomUUID();
  if (useMemory()) {
    const key = holdKey(tableId, slot);
    if (readMemoryHold(key)) return null;
    const hold = { holdId, expiresAt: Date.now() + HOLD_TTL_MS };
    memoryHolds.set(key, hold);
    return hold;
  }
  const result = await redis.set(holdKey(tableId, slot), holdId, "PX", HOLD_TTL_MS, "NX");
  if (result !== "OK") return null;
  return { holdId, expiresAt: Date.now() + HOLD_TTL_MS };
}

export async function verifyHold(tableId: string, slot: string, holdId: string): Promise<boolean> {
  if (useMemory()) return readMemoryHold(holdKey(tableId, slot))?.holdId === holdId;
  const value = await redis.get(holdKey(tableId, slot));
  return value === holdId;
}

export async function releaseHold(tableId: string, slot: string, holdId: string): Promise<void> {
  if (useMemory()) {
    const key = holdKey(tableId, slot);
    if (readMemoryHold(key)?.holdId === holdId) memoryHolds.delete(key);
    return;
  }
  const value = await redis.get(holdKey(tableId, slot));
  if (value === holdId) {
    await redis.del(holdKey(tableId, slot));
  }
}

export async function listHeldTableIdsForSlot(slot: string): Promise<string[]> {
  const prefix = `table-hold:${slot}:`;
  const keys = useMemory()
    ? [...memoryHolds.keys()].filter((k) => k.startsWith(prefix) && readMemoryHold(k))
    : await redis.keys(`${prefix}*`);
  return keys.map((k) => k.split(":").pop()!);
}
