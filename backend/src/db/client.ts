import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import path from "path";

// Local dev: a SQLite file on disk (the default, or DATABASE_URL="file:...").
// Production: a hosted Turso database, which is SQLite over the network —
// DATABASE_URL="libsql://..." plus DATABASE_AUTH_TOKEN.
const url = process.env.DATABASE_URL?.trim() || `file:${path.join(__dirname, "../../dev.db")}`;

export const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN?.trim() || undefined });
export const db = drizzle(client, { schema });
