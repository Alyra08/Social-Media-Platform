import "server-only";
import path from "node:path";
import { createDb, migrationCount, runMigrations, type Db } from "./client";
import { loadKeys } from "@/lib/keys";

/**
 * Single shared database handle.
 * - DATABASE_URL set  → PostgreSQL via node-postgres (production).
 * - DATABASE_URL unset → embedded PostgreSQL (PGlite) stored in ./.data/pg (local development).
 * New migrations added while the server is running (for example after pulling an update in
 * development) are applied to the open connection on the next request, without a restart.
 */
const globalForDb = globalThis as unknown as { __sbfDb?: Promise<Db>; __sbfMigrated?: number; __sbfMigrating?: Promise<void> | null };
const migrationsFolder = () => path.join(process.cwd(), "drizzle");

export function getDb(): Promise<Db> {
  if (!globalForDb.__sbfDb) {
    globalForDb.__sbfDb = createDb({
      databaseUrl: process.env.DATABASE_URL,
      dataDir: process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pg"),
      migrationsFolder: migrationsFolder(),
    }).then(async (db) => {
      globalForDb.__sbfMigrated = migrationCount(migrationsFolder());
      await loadKeys(db, { force: true }).catch((e) => console.error("[sbf] could not load in-app keys:", e));
      return db;
    });
  }
  return globalForDb.__sbfDb.then(async (db) => {
    // Production applies migrations at start-up; only development checks for new ones while running.
    const want = process.env.NODE_ENV === "production" ? 0 : migrationCount(migrationsFolder());
    if ((globalForDb.__sbfMigrated ?? 0) < want) {
      globalForDb.__sbfMigrating ??= runMigrations(db, { databaseUrl: process.env.DATABASE_URL, migrationsFolder: migrationsFolder() })
        .then(() => {
          globalForDb.__sbfMigrated = want;
          console.log(`[sbf] applied new database migrations (${want} total)`);
        })
        .finally(() => {
          globalForDb.__sbfMigrating = null;
        });
      await globalForDb.__sbfMigrating;
    }
    // Keys added in Settings (possibly on another instance) are picked up within a minute.
    void loadKeys(db).catch(() => {});
    return db;
  });
}

export * as t from "./schema";
