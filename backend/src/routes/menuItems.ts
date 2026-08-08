import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { menuItems } from "../db/schema";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();

// Public: list menu items. Guests only ever see available items;
// staff/managers can pass ?includeUnavailable=true to see 86'd items too.
router.get("/", async (req, res) => {
  const includeUnavailable = req.query.includeUnavailable === "true";
  const category = typeof req.query.category === "string" ? req.query.category : undefined;

  const all = await db.query.menuItems.findMany({
    orderBy: (m, { asc }) => [asc(m.category), asc(m.name)],
  });

  const filtered = all
    .filter((item) => includeUnavailable || item.isAvailable)
    .filter((item) => !category || item.category.toLowerCase() === category.toLowerCase())
    .map((item) => ({ ...item, dietaryTags: item.dietaryTags.split(",").filter(Boolean) }));

  res.json(filtered);
});

router.get("/:id", async (req, res) => {
  const item = await db.query.menuItems.findFirst({ where: eq(menuItems.id, (req.params.id as string)) });
  if (!item) return res.status(404).json({ error: "Menu item not found" });
  res.json({ ...item, dietaryTags: item.dietaryTags.split(",").filter(Boolean) });
});

const menuItemSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(5),
  priceKes: z.number().int().positive("Price must be a positive whole number of KSh"),
  category: z.enum(["Starters", "Mains", "Grills", "Vegetarian", "Drinks", "Desserts"]),
  dietaryTags: z.array(z.string()).default([]),
  imageUrl: z.string().url(),
  isAvailable: z.boolean().default(true),
});

// Staff-and-above only: create, update, delete, and toggle availability ("86" an item).
router.post("/", requireAuth, requireRole("STAFF", "MANAGER", "OWNER"), async (req: AuthedRequest, res) => {
  const parsed = menuItemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const { dietaryTags, ...rest } = parsed.data;
  const [item] = await db
    .insert(menuItems)
    .values({ ...rest, dietaryTags: dietaryTags.join(",") })
    .returning();
  res.status(201).json({ ...item, dietaryTags });
});

router.patch("/:id", requireAuth, requireRole("STAFF", "MANAGER", "OWNER"), async (req: AuthedRequest, res) => {
  const parsed = menuItemSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0].message });
  }
  const existing = await db.query.menuItems.findFirst({ where: eq(menuItems.id, (req.params.id as string)) });
  if (!existing) return res.status(404).json({ error: "Menu item not found" });

  const { dietaryTags, ...rest } = parsed.data;
  const updates: Record<string, unknown> = { ...rest };
  if (dietaryTags) updates.dietaryTags = dietaryTags.join(",");

  const [item] = await db
    .update(menuItems)
    .set(updates)
    .where(eq(menuItems.id, (req.params.id as string)))
    .returning();
  res.json({ ...item, dietaryTags: item.dietaryTags.split(",").filter(Boolean) });
});

router.patch(
  "/:id/availability",
  requireAuth,
  requireRole("STAFF", "MANAGER", "OWNER"),
  async (req: AuthedRequest, res) => {
    const schema = z.object({ isAvailable: z.boolean() });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: "isAvailable must be true or false" });

    const existing = await db.query.menuItems.findFirst({ where: eq(menuItems.id, (req.params.id as string)) });
    if (!existing) return res.status(404).json({ error: "Menu item not found" });

    const [item] = await db
      .update(menuItems)
      .set({ isAvailable: parsed.data.isAvailable })
      .where(eq(menuItems.id, (req.params.id as string)))
      .returning();
    res.json({ ...item, dietaryTags: item.dietaryTags.split(",").filter(Boolean) });
  }
);

router.delete("/:id", requireAuth, requireRole("MANAGER", "OWNER"), async (req: AuthedRequest, res) => {
  const existing = await db.query.menuItems.findFirst({ where: eq(menuItems.id, (req.params.id as string)) });
  if (!existing) return res.status(404).json({ error: "Menu item not found" });
  await db.delete(menuItems).where(eq(menuItems.id, (req.params.id as string)));
  res.status(204).send();
});

export default router;
