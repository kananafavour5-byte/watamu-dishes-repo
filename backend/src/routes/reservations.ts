import { Router } from "express";
import { z } from "zod";
import { eq, and, inArray } from "drizzle-orm";
import { db } from "../db/client";
import { reservations, tables, users } from "../db/schema";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";
import { acquireHold, verifyHold, releaseHold, listHeldTableIdsForSlot } from "../services/tableLock";
import { sendSms, sendEmail } from "../services/notifications";

const router = Router();

const ACTIVE_RESERVATION_STATUSES = ["REQUESTED", "CONFIRMED", "SEATED"] as const;

// Reservation slots are treated as exact timestamps (the frontend only offers
// bookable slot times, e.g. every 30 minutes) rather than open time ranges —
// this keeps the double-booking check simple: a table is unavailable for a
// slot if it already has an active DB reservation at that exact timestamp,
// OR if someone else currently holds a Redis lock on it for that slot.
function slotKey(datetimeIso: string): string {
  return new Date(datetimeIso).toISOString();
}

// GET /reservations/availability?datetime=...&partySize=4
router.get("/availability", async (req, res) => {
  const schema = z.object({
    datetime: z.string().datetime({ message: "datetime must be an ISO timestamp" }),
    partySize: z.coerce.number().int().positive(),
  });
  const parsed = schema.safeParse(req.query);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { datetime, partySize } = parsed.data;
  const slot = slotKey(datetime);

  const candidateTables = await db.query.tables.findMany({
    where: (t, { gte }) => gte(t.capacity, partySize),
  });

  const bookedReservations = await db.query.reservations.findMany({
    where: and(
      eq(reservations.datetime, new Date(slot)),
      inArray(reservations.status, [...ACTIVE_RESERVATION_STATUSES])
    ),
  });
  const bookedTableIds = new Set(bookedReservations.map((r) => r.tableId).filter(Boolean));
  const heldTableIds = new Set(await listHeldTableIdsForSlot(slot));

  const available = candidateTables.filter((t) => !bookedTableIds.has(t.id) && !heldTableIds.has(t.id));

  res.json(
    available.map((t) => ({
      id: t.id,
      label: t.label,
      capacity: t.capacity,
      locationZone: t.locationZone,
    }))
  );
});

// POST /reservations/hold — take a short-lived lock on a table+slot while the
// guest finishes the booking form.
router.post("/hold", async (req, res) => {
  const schema = z.object({ tableId: z.string(), datetime: z.string().datetime() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { tableId, datetime } = parsed.data;
  const slot = slotKey(datetime);

  const table = await db.query.tables.findFirst({ where: eq(tables.id, tableId) });
  if (!table) return res.status(404).json({ error: "Table not found" });

  const hold = await acquireHold(tableId, slot);
  if (!hold) {
    return res
      .status(409)
      .json({ error: "Someone else is currently booking this table for that time — try another." });
  }

  res.status(201).json({ holdId: hold.holdId, expiresAt: hold.expiresAt, tableId, slot });
});

// POST /reservations — confirm a held table into a real reservation.
const createReservationSchema = z.object({
  tableId: z.string(),
  datetime: z.string().datetime(),
  holdId: z.string(),
  partySize: z.number().int().positive(),
  specialRequests: z.string().optional(),
  phone: z.string().min(9),
});

router.post("/", requireAuth, async (req: AuthedRequest, res) => {
  const parsed = createReservationSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

  const { tableId, datetime, holdId, partySize, specialRequests, phone } = parsed.data;
  const slot = slotKey(datetime);

  const holdValid = await verifyHold(tableId, slot, holdId);
  if (!holdValid) {
    return res.status(409).json({
      error: "Your hold on this table expired or was taken by someone else. Please choose a table again.",
    });
  }

  const table = await db.query.tables.findFirst({ where: eq(tables.id, tableId) });
  if (!table) return res.status(404).json({ error: "Table not found" });
  if (partySize > table.capacity) {
    return res.status(400).json({ error: `Table ${table.label} only seats ${table.capacity}` });
  }

  const [reservation] = await db
    .insert(reservations)
    .values({
      userId: req.user!.sub,
      partySize,
      datetime: new Date(slot),
      tableId,
      status: "REQUESTED",
      specialRequests,
    })
    .returning();

  // The DB row now exists, so the Redis hold has done its job — release it.
  await releaseHold(tableId, slot, holdId);

  const when = new Date(slot).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" });
  await sendSms(
    phone,
    `Watamu Dishes: your table for ${partySize} on ${when} is booked (Table ${table.label}). See you then!`
  );

  const user = await db.query.users.findFirst({ where: eq(users.id, req.user!.sub) });
  if (user?.email) {
    await sendEmail(
      user.email,
      "Your reservation at Watamu Dishes",
      `Table ${table.label} for ${partySize}, ${when}. Reservation ID: ${reservation.id}`
    );
  }

  res.status(201).json(reservation);
});

router.get("/", requireAuth, async (req: AuthedRequest, res) => {
  const isStaff = ["STAFF", "MANAGER", "OWNER"].includes(req.user!.role);
  const all = await db.query.reservations.findMany({
    orderBy: (r, { asc }) => [asc(r.datetime)],
  });
  const scoped = isStaff ? all : all.filter((r) => r.userId === req.user!.sub);
  res.json(scoped);
});

const statusTransitions: Record<string, string[]> = {
  REQUESTED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SEATED", "NO_SHOW", "CANCELLED"],
  SEATED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

router.patch(
  "/:id/status",
  requireAuth,
  requireRole("STAFF", "MANAGER", "OWNER"),
  async (req, res) => {
    const schema = z.object({
      status: z.enum(["CONFIRMED", "SEATED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "Invalid status" });

    const reservation = await db.query.reservations.findFirst({
      where: eq(reservations.id, req.params.id as string),
    });
    if (!reservation) return res.status(404).json({ error: "Reservation not found" });

    const allowed = statusTransitions[reservation.status] || [];
    if (!allowed.includes(parsed.data.status)) {
      return res
        .status(400)
        .json({ error: `Cannot move a ${reservation.status} reservation to ${parsed.data.status}` });
    }

    const [updated] = await db
      .update(reservations)
      .set({ status: parsed.data.status })
      .where(eq(reservations.id, req.params.id as string))
      .returning();

    res.json(updated);
  }
);

export default router;
