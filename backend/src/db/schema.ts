// Watamu Dishes — Data Model (Drizzle ORM / SQLite)
//
// Phase 1 implements full CRUD + auth against `users` and `menuItems`.
// The remaining tables (tables, reservations, orders, payments, loyalty)
// are modeled now so Phase 2–4 build on a stable schema instead of a
// migration later. Swapping to Postgres in production only requires
// changing the driver in `src/db/client.ts` — table definitions below
// are standard SQL and translate directly.

import {
  sqliteTable,
  text,
  integer,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["GUEST", "STAFF", "MANAGER", "OWNER"] })
    .notNull()
    .default("GUEST"),
  loyaltyTier: text("loyalty_tier").notNull().default("bronze"),
  dietaryRestrictions: text("dietary_restrictions"),
  createdAt: createdAt(),
});

export const menuItems = sqliteTable("menu_items", {
  id: id(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  priceKes: integer("price_kes").notNull(), // whole KSh, no float rounding
  category: text("category").notNull(), // Starters | Mains | Grills | Vegetarian | Drinks | Desserts
  dietaryTags: text("dietary_tags").notNull().default(""), // comma-separated
  imageUrl: text("image_url").notNull(),
  isAvailable: integer("is_available", { mode: "boolean" }).notNull().default(true),
  createdAt: createdAt(),
});

export const tables = sqliteTable("tables", {
  id: id(),
  label: text("label").notNull().unique(),
  capacity: integer("capacity").notNull(),
  locationZone: text("location_zone").notNull(),
  status: text("status").notNull().default("available"),
});

export const reservations = sqliteTable("reservations", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  partySize: integer("party_size").notNull(),
  datetime: integer("datetime", { mode: "timestamp" }).notNull(),
  tableId: text("table_id").references(() => tables.id),
  status: text("status", {
    enum: ["REQUESTED", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED", "NO_SHOW"],
  })
    .notNull()
    .default("REQUESTED"),
  specialRequests: text("special_requests"),
  createdAt: createdAt(),
});

export const orders = sqliteTable("orders", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  itemsJson: text("items_json").notNull(), // [{ menuItemId, name, priceKes, qty, modifiers }]
  totalKes: integer("total_kes").notNull(),
  paymentStatus: text("payment_status", {
    enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
  })
    .notNull()
    .default("PENDING"),
  fulfillmentType: text("fulfillment_type", {
    enum: ["DELIVERY", "PICKUP", "DINE_IN"],
  }).notNull(),
  mpesaReceipt: text("mpesa_receipt"),
  status: text("status", {
    enum: ["PENDING", "CONFIRMED", "PREPARING", "READY", "COMPLETED", "CANCELLED"],
  })
    .notNull()
    .default("PENDING"),
  createdAt: createdAt(),
});

export const payments = sqliteTable("payments", {
  id: id(),
  orderId: text("order_id")
    .notNull()
    .references(() => orders.id),
  provider: text("provider").notNull(), // "mpesa" | "flutterwave" | "stripe"
  amountKes: integer("amount_kes").notNull(),
  status: text("status", { enum: ["PENDING", "PAID", "FAILED", "REFUNDED"] })
    .notNull()
    .default("PENDING"),
  providerReference: text("provider_reference"),
  createdAt: createdAt(),
});

export const loyaltyLedger = sqliteTable("loyalty_ledger", {
  id: id(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id),
  pointsDelta: integer("points_delta").notNull(),
  reason: text("reason").notNull(),
  createdAt: createdAt(),
});
