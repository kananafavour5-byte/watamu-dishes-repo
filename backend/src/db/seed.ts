import "dotenv/config";
import { db, sqlite } from "./client";
import { menuItems, users, tables } from "./schema";
import { starterMenu, starterTables } from "./starterData";
import { hashPassword } from "../utils/auth";

async function seed() {
  // This resets the menu and creates a publicly known owner login.
  if (process.env.NODE_ENV === "production") {
    throw new Error("The demo seed is for local development only — production uses src/db/setup.ts");
  }
  console.log("Seeding Watamu Dishes database...");

  // Safe to re-run: orders keep their own copy of each dish, so the menu can be
  // replaced outright. Tables are referenced by reservations, so existing ones
  // are kept instead of deleted.
  db.transaction((tx) => {
    tx.delete(menuItems).run();
    tx.insert(menuItems).values(starterMenu).run();
  });
  console.log(`Inserted ${starterMenu.length} menu items.`);

  await db.insert(tables).values(starterTables).onConflictDoNothing({ target: tables.label });
  console.log(`Ensured ${starterTables.length} tables exist.`);

  const existingOwner = await db.query.users.findFirst({
    where: (u, { eq }) => eq(u.email, "owner@watamudishes.co.ke"),
  });
  if (!existingOwner) {
    await db.insert(users).values({
      name: "Watamu Dishes Owner",
      email: "owner@watamudishes.co.ke",
      phone: "+254700000000",
      passwordHash: await hashPassword("ChangeMe123!"),
      role: "OWNER",
    });
    console.log("Created demo OWNER account: owner@watamudishes.co.ke / ChangeMe123!");
  }

  console.log("Seed complete.");
  sqlite.close();
}

seed().catch((err) => {
  console.error(err);
  sqlite.close();
  process.exit(1);
});
