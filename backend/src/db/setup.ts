import "dotenv/config";
import path from "path";
import { migrate } from "drizzle-orm/libsql/migrator";
import { z } from "zod";
import { db, client } from "./client";
import { menuItems, tables, users } from "./schema";
import { starterMenu, starterTables } from "./starterData";
import { hashPassword } from "../utils/auth";

// Runs before every production start. Unlike the demo seed it never overwrites
// anything staff have changed: starter data only goes into empty tables.

const envSchema = z.object({
  // Without this the data would go to a local file that the host throws away.
  DATABASE_URL: z.string("DATABASE_URL must be set").trim().min(1, "DATABASE_URL must be set"),
  OWNER_EMAIL: z.string().trim().email("OWNER_EMAIL must be a valid email address"),
  OWNER_PASSWORD: z
    .string()
    .min(12, "OWNER_PASSWORD must be at least 12 characters")
    .refine((p) => p !== "ChangeMe123!", "OWNER_PASSWORD must not be the demo password"),
});

async function setup() {
  const env = envSchema.safeParse(process.env);
  if (!env.success) {
    throw new Error(env.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  }

  try {
    await client.execute("SELECT 1");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error(`Couldn't connect to the database — check DATABASE_URL and DATABASE_AUTH_TOKEN (${reason})`);
  }

  await migrate(db, { migrationsFolder: path.join(__dirname, "../../drizzle") });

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
  const passwordHash = await hashPassword(env.data.OWNER_PASSWORD);
  await db
    .insert(users)
    .values({ name: "Watamu Dishes Owner", email: env.data.OWNER_EMAIL, passwordHash, role: "OWNER" })
    .onConflictDoUpdate({ target: users.email, set: { passwordHash, role: "OWNER" } });
  console.log("[setup] database ready");
}

setup()
  .catch((err) => {
    console.error("[setup] failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => client.close());
