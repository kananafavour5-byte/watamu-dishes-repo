import { Router } from "express";
import { z } from "zod";
import { eq, desc, sum } from "drizzle-orm";
import { db } from "../db/client";
import { orders, menuItems, payments, loyaltyLedger, users } from "../db/schema";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";
import { initiateStkPush, isMockMode } from "../services/mpesa";
import { broadcastOrderEvent } from "../ws";

const router = Router();

const cartItemSchema = z.object({
  menuItemId: z.string(),
  qty: z.number().int().positive(),
  modifiers: z.array(z.string()).default([]),
});

const createOrderSchema = z.object({
  items: z.array(cartItemSchema).min(1, "Cart cannot be empty"),
  fulfillmentType: z.enum(["DELIVERY", "PICKUP", "DINE_IN"]),
  phone: z.string().min(9, "Enter a valid phone number for M-Pesa payment"),
});

const STATUS_ORDER = ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED"] as const;
const nextStatusMap: Record<string, string | null> = {
  PENDING: "CONFIRMED",
  CONFIRMED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
  COMPLETED: null,
  CANCELLED: null,
};

const POINTS_PER_KES = 1 / 100; // 1 loyalty point per KSh 100 spent

async function tierFromPoints(points: number): Promise<string> {
  if (points >= 2000) return "platinum";
  if (points >= 800) return "gold";
  if (points >= 200) return "silver";
  return "bronze";
}

async function awardLoyaltyPoints(userId: string, orderId: string, totalKes: number) {
  const pointsEarned = Math.floor(totalKes * POINTS_PER_KES);
  if (pointsEarned <= 0) return;

  await db.insert(loyaltyLedger).values({
    userId,
    pointsDelta: pointsEarned,
    reason: `Order ${orderId} completed`,
  });

  const [{ total }] = await db
    .select({ total: sum(loyaltyLedger.pointsDelta) })
    .from(loyaltyLedger)
    .where(eq(loyaltyLedger.userId, userId));

  const newTier = await tierFromPoints(Number(total) || 0);
  await db.update(users).set({ loyaltyTier: newTier }).where(eq(users.id, userId));
}

// Create an order from a cart and kick off M-Pesa STK Push.
router.post("/", requireAuth, async (req: AuthedRequest, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { items, fulfillmentType, phone } = parsed.data;

  // Price server-side from the DB — never trust client-submitted prices.
  const priced: { menuItemId: string; name: string; priceKes: number; qty: number; modifiers: string[] }[] =
    [];
  let totalKes = 0;

  for (const line of items) {
    const item = await db.query.menuItems.findFirst({ where: eq(menuItems.id, line.menuItemId) });
    // menuItemId lets the client drop the offending line from a stale saved cart.
    if (!item) {
      return res
        .status(400)
        .json({ error: "A dish in your cart is no longer on the menu", menuItemId: line.menuItemId });
    }
    if (!item.isAvailable) {
      return res
        .status(400)
        .json({ error: `${item.name} is sold out right now`, menuItemId: line.menuItemId });
    }
    priced.push({
      menuItemId: item.id,
      name: item.name,
      priceKes: item.priceKes,
      qty: line.qty,
      modifiers: line.modifiers,
    });
    totalKes += item.priceKes * line.qty;
  }

  const [order] = await db
    .insert(orders)
    .values({
      userId: req.user!.sub,
      itemsJson: JSON.stringify(priced),
      totalKes,
      fulfillmentType,
      status: "PENDING",
      paymentStatus: "PENDING",
    })
    .returning();

  broadcastOrderEvent({ type: "order:created", order: { ...order, items: priced } });

  // Kick off payment (mock or live, depending on MPESA_MOCK env).
  const stk = await initiateStkPush({ phone, amountKes: totalKes, orderId: order.id });

  await db.insert(payments).values({
    orderId: order.id,
    provider: "mpesa",
    amountKes: totalKes,
    status: "PENDING",
    providerReference: stk.checkoutRequestId,
  });

  res.status(201).json({
    order: { ...order, items: priced },
    payment: { checkoutRequestId: stk.checkoutRequestId, mock: stk.mock },
  });
});

// List orders — guests see only their own, staff+ see everything.
router.get("/", requireAuth, async (req: AuthedRequest, res) => {
  const isStaff = ["STAFF", "MANAGER", "OWNER"].includes(req.user!.role);
  const all = await db.query.orders.findMany({ orderBy: [desc(orders.createdAt)] });
  const scoped = isStaff ? all : all.filter((o) => o.userId === req.user!.sub);
  res.json(scoped.map((o) => ({ ...o, items: JSON.parse(o.itemsJson) })));
});

router.get("/:id", requireAuth, async (req: AuthedRequest, res) => {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, (req.params.id as string)) });
  if (!order) return res.status(404).json({ error: "Order not found" });
  const isStaff = ["STAFF", "MANAGER", "OWNER"].includes(req.user!.role);
  if (!isStaff && order.userId !== req.user!.sub) {
    return res.status(403).json({ error: "You don't have access to this order" });
  }
  res.json({ ...order, items: JSON.parse(order.itemsJson) });
});

// Advance an order to the next stage in the pipeline (kitchen display use).
router.patch("/:id/advance", requireAuth, requireRole("STAFF", "MANAGER", "OWNER"), async (req, res) => {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, (req.params.id as string)) });
  if (!order) return res.status(404).json({ error: "Order not found" });

  const next = nextStatusMap[order.status];
  if (!next) return res.status(400).json({ error: `Order is already ${order.status.toLowerCase()}` });

  const [updated] = await db
    .update(orders)
    .set({ status: next as (typeof STATUS_ORDER)[number] })
    .where(eq(orders.id, (req.params.id as string)))
    .returning();

  if (updated.status === "COMPLETED") {
    await awardLoyaltyPoints(updated.userId, updated.id, updated.totalKes);
  }

  broadcastOrderEvent({ type: "order:status_changed", orderId: updated.id, status: updated.status });
  res.json({ ...updated, items: JSON.parse(updated.itemsJson) });
});

router.patch("/:id/cancel", requireAuth, requireRole("STAFF", "MANAGER", "OWNER"), async (req, res) => {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, (req.params.id as string)) });
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (["COMPLETED", "CANCELLED"].includes(order.status)) {
    return res.status(400).json({ error: `Cannot cancel an order that is already ${order.status.toLowerCase()}` });
  }

  const [updated] = await db
    .update(orders)
    .set({ status: "CANCELLED" })
    .where(eq(orders.id, (req.params.id as string)))
    .returning();

  broadcastOrderEvent({ type: "order:status_changed", orderId: updated.id, status: updated.status });
  res.json({ ...updated, items: JSON.parse(updated.itemsJson) });
});

// Dev-only helper: manually simulate the M-Pesa callback in mock mode so the
// full payment → kitchen flow can be exercised without live Daraja credentials.
router.post("/:id/simulate-payment", requireAuth, async (req: AuthedRequest, res) => {
  if (!isMockMode()) {
    return res.status(400).json({ error: "Simulate-payment is only available in MPESA_MOCK mode" });
  }
  const order = await db.query.orders.findFirst({ where: eq(orders.id, (req.params.id as string)) });
  if (!order) return res.status(404).json({ error: "Order not found" });
  const isStaff = ["STAFF", "MANAGER", "OWNER"].includes(req.user!.role);
  if (!isStaff && order.userId !== req.user!.sub) {
    return res.status(403).json({ error: "You don't have access to this order" });
  }
  // Only an unpaid, still-pending order can be paid — otherwise a repeat call
  // would send a finished or cancelled order back to the kitchen.
  if (order.status !== "PENDING" || order.paymentStatus === "PAID") {
    return res.status(400).json({ error: "This order is no longer awaiting payment" });
  }

  const [updatedOrder] = await db
    .update(orders)
    .set({ paymentStatus: "PAID", status: "CONFIRMED", mpesaReceipt: `MOCK${Date.now()}` })
    .where(eq(orders.id, (req.params.id as string)))
    .returning();

  await db
    .update(payments)
    .set({ status: "PAID", providerReference: updatedOrder.mpesaReceipt || undefined })
    .where(eq(payments.orderId, (req.params.id as string)));

  broadcastOrderEvent({ type: "order:paid", orderId: updatedOrder.id });
  broadcastOrderEvent({ type: "order:status_changed", orderId: updatedOrder.id, status: updatedOrder.status });

  res.json({ ...updatedOrder, items: JSON.parse(updatedOrder.itemsJson) });
});

export default router;
