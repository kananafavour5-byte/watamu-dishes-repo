import { randomUUID } from "crypto";
import type Redis from "ioredis";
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

// Without Redis, holds are kept in this process. That is enough for a single API
// instance (local dev, or one small server). To run several instances, set
// REDIS_URL so they share locks: once it is set in production, an outage is an
// error rather than a silent switch to per-instance locks.
const memoryHolds = new Map<string, TableHold>();

function sharedRedis(): Redis | null {
  if (!redis) return null;
  if (process.env.NODE_ENV !== "production" && redis.status !== "ready") return null;
  return redis;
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
  const redis = sharedRedis();
  if (!redis) {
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
  const redis = sharedRedis();
  if (!redis) return readMemoryHold(holdKey(tableId, slot))?.holdId === holdId;
  const value = await redis.get(holdKey(tableId, slot));
  return value === holdId;
}

export async function releaseHold(tableId: string, slot: string, holdId: string): Promise<void> {
  const redis = sharedRedis();
  if (!redis) {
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
  const redis = sharedRedis();
  const keys = redis
    ? await redis.keys(`${prefix}*`)
    : [...memoryHolds.keys()].filter((k) => k.startsWith(prefix) && readMemoryHold(k));
  return keys.map((k) => k.split(":").pop()!);
}
