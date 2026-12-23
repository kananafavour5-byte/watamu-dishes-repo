import "dotenv/config";
import path from "path";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { z } from "zod";
import { db, sqlite } from "./client";
import { menuItems, tables, users } from "./schema";
import { starterMenu, starterTables } from "./starterData";
import { hashPassword } from "../utils/auth";

// Runs before every production start. Unlike the demo seed it never overwrites
// anything staff have changed: starter data only goes into empty tables.

const ownerSchema = z.object({
  OWNER_EMAIL: z.string().trim().email("OWNER_EMAIL must be a valid email address"),
  OWNER_PASSWORD: z
    .string()
    .min(12, "OWNER_PASSWORD must be at least 12 characters")
    .refine((p) => p !== "ChangeMe123!", "OWNER_PASSWORD must not be the demo password"),
});

async function setup() {
  const owner = ownerSchema.safeParse(process.env);
  if (!owner.success) {
    throw new Error(owner.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }

  migrate(db, { migrationsFolder: path.join(__dirname, "../../drizzle") });

  if (!(await db.query.menuItems.findFirst())) {
    await db.insert(menuItems).values(starterMenu);
    console.log(`[setup] added ${starterMenu.length} starter dishes`);
  }
  if (!(await db.query.tables.findFirst())) {
    await db.insert(tables).values(starterTables);
    console.log(`[setup] added ${starterTables.length} starter tables`);
  }

  // The environment is the source of truth for the owner login, so changing
  // OWNER_PASSWORD and restarting is how the password is changed.
  const passwordHash = await hashPassword(owner.data.OWNER_PASSWORD);
  await db
    .insert(users)
    .values({ name: "Watamu Dishes Owner", email: owner.data.OWNER_EMAIL, passwordHash, role: "OWNER" })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash, role: "OWNER" } });
  console.log("[setup] database ready");
}

setup()
  .catch((err) => {
    console.error("[setup] failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => sqlite.close());
