import { Router } from "express";
import { eq, sum } from "drizzle-orm";
import { db } from "../db/client";
import { loyaltyLedger } from "../db/schema";
import { requireAuth, AuthedRequest } from "../middleware/auth";

const router = Router();

function tierForPoints(points: number): string {
  if (points >= 2000) return "platinum";
  if (points >= 800) return "gold";
  if (points >= 200) return "silver";
  return "bronze";
}

router.get("/me", requireAuth, async (req: AuthedRequest, res) => {
  const [{ total }] = await db
    .select({ total: sum(loyaltyLedger.pointsDelta) })
    .from(loyaltyLedger)
    .where(eq(loyaltyLedger.userId, req.user!.sub));

  const points = Number(total) || 0;

  const history = await db.query.loyaltyLedger.findMany({
    where: eq(loyaltyLedger.userId, req.user!.sub),
    orderBy: (l, { desc }) => [desc(l.createdAt)],
    limit: 20,
  });

  res.json({ points, tier: tierForPoints(points), history });
});

export default router;
