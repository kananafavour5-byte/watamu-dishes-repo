import Redis from "ioredis";

// Used for short-lived table-hold locks during the reservation flow, so two
// guests can't both be mid-checkout on the same table/time-slot at once —
// see src/services/tableLock.ts. REDIS_URL defaults to a local instance.
export const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: 2,
  lazyConnect: false,
});

redis.on("error", (err) => {
  console.error("[redis] connection error:", err.message);
});

redis.on("connect", () => {
  console.log("[redis] connected");
});
