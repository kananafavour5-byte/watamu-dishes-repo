import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";

// Local dev: SQLite file on disk.
// Production: point DATABASE_URL at Postgres and swap this file's driver
// to `drizzle-orm/node-postgres` — the schema.ts table definitions are
// standard SQL and require no changes to migrate.
const dbPath = process.env.DATABASE_URL?.replace("file:", "") || path.join(__dirname, "../../dev.db");

const sqlite = new Database(dbPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });
export { sqlite };
