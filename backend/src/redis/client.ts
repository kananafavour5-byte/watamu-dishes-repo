import Redis from "ioredis";

// Used for short-lived table-hold locks during the reservation flow, so two
// guests can't both be mid-checkout on the same table/time-slot at once —
// see src/services/tableLock.ts. In production Redis is used only if REDIS_URL
// is set; in development it defaults to a local instance.
const url =
  process.env.REDIS_URL || (process.env.NODE_ENV === "production" ? null : "redis://localhost:6379");

export const redis = url ? new Redis(url, { maxRetriesPerRequest: 2, lazyConnect: false }) : null;

// ioredis keeps retrying in the background; report an outage once, not per retry.
let outageReported = false;

redis?.on("error", (err) => {
  if (outageReported) return;
  outageReported = true;
  console.error("[redis] connection error:", err.message);
  if (process.env.NODE_ENV !== "production") {
    console.warn("[redis] not available — holding tables in memory instead (local dev only)");
  }
});

redis?.on("connect", () => {
  outageReported = false;
  console.log("[redis] connected");
});
