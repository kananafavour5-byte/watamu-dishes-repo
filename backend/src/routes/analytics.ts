import { Router } from "express";
import { eq, gte, and } from "drizzle-orm";
import { db } from "../db/client";
import { orders, reservations } from "../db/schema";
import { requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get("/summary", requireAuth, requireRole("MANAGER", "OWNER"), async (req, res) => {
  const daysBack = Number(req.query.days) || 30;
  const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

  const completedOrders = await db.query.orders.findMany({
    where: and(eq(orders.status, "COMPLETED"), gte(orders.createdAt, since)),
  });

  const totalRevenueKes = completedOrders.reduce((sum, o) => sum + o.totalKes, 0);
  const orderCount = completedOrders.length;
  const averageTicketKes = orderCount > 0 ? Math.round(totalRevenueKes / orderCount) : 0;

  // Revenue grouped by day (for a simple bar chart on the frontend).
  const revenueByDay = new Map<string, number>();
  for (const order of completedOrders) {
    const day = new Date(order.createdAt).toISOString().slice(0, 10);
    revenueByDay.set(day, (revenueByDay.get(day) || 0) + order.totalKes);
  }

  // Top dishes by quantity sold — parsed out of the JSON line items since
  // Phase 2 stores order lines denormalized rather than as a join table.
  const dishCounts = new Map<string, { name: string; qty: number; revenueKes: number }>();
  for (const order of completedOrders) {
    const items: { name: string; qty: number; priceKes: number }[] = JSON.parse(order.itemsJson);
    for (const item of items) {
      const existing = dishCounts.get(item.name) || { name: item.name, qty: 0, revenueKes: 0 };
      existing.qty += item.qty;
      existing.revenueKes += item.qty * item.priceKes;
      dishCounts.set(item.name, existing);
    }
  }
  const topDishes = Array.from(dishCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // Reservation no-show rate over the same window.
  const recentReservations = await db.query.reservations.findMany({
    where: gte(reservations.createdAt, since),
  });
  const finished = recentReservations.filter((r) => ["COMPLETED", "NO_SHOW"].includes(r.status));
  const noShows = finished.filter((r) => r.status === "NO_SHOW").length;
  const noShowRate = finished.length > 0 ? Math.round((noShows / finished.length) * 100) : 0;

  res.json({
    windowDays: daysBack,
    totalRevenueKes,
    orderCount,
    averageTicketKes,
    revenueByDay: Array.from(revenueByDay.entries())
      .map(([day, revenueKes]) => ({ day, revenueKes }))
      .sort((a, b) => a.day.localeCompare(b.day)),
    topDishes,
    reservations: {
      total: recentReservations.length,
      completed: finished.length - noShows,
      noShows,
      noShowRate,
    },
  });
});

export default router;
