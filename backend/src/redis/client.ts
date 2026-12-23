import Redis from "ioredis";

// Used for short-lived table-hold locks during the reservation flow, so two
// guests can't both be mid-checkout on the same table/time-slot at once —
// see src/services/tableLock.ts. REDIS_URL defaults to a local instance.
export const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: 2,
  lazyConnect: false,
});

// ioredis keeps retrying in the background; report an outage once, not per retry.
let outageReported = false;

redis.on("error", (err) => {
  if (outageReported) return;
  outageReported = true;
  console.error("[redis] connection error:", err.message);
  if (process.env.NODE_ENV !== "production") {
    console.warn("[redis] not available — holding tables in memory instead (local dev only)");
  }
});

redis.on("connect", () => {
  outageReported = false;
  console.log("[redis] connected");
});
