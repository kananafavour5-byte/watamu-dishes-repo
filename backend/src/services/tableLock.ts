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

function holdKey(tableId: string, slot: string): string {
  return `table-hold:${slot}:${tableId}`;
}

export interface TableHold {
  holdId: string;
  expiresAt: number;
}

export async function acquireHold(tableId: string, slot: string): Promise<TableHold | null> {
  const holdId = randomUUID();
  const result = await redis.set(holdKey(tableId, slot), holdId, "PX", HOLD_TTL_MS, "NX");
  if (result !== "OK") return null;
  return { holdId, expiresAt: Date.now() + HOLD_TTL_MS };
}

export async function verifyHold(tableId: string, slot: string, holdId: string): Promise<boolean> {
  const value = await redis.get(holdKey(tableId, slot));
  return value === holdId;
}

export async function releaseHold(tableId: string, slot: string, holdId: string): Promise<void> {
  const value = await redis.get(holdKey(tableId, slot));
  if (value === holdId) {
    await redis.del(holdKey(tableId, slot));
  }
}

export async function listHeldTableIdsForSlot(slot: string): Promise<string[]> {
  const keys = await redis.keys(`table-hold:${slot}:*`);
  return keys.map((k) => k.split(":").pop()!);
}
