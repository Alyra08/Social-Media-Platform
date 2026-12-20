import fs from "node:fs";
import path from "node:path";
import { and, eq, inArray, lt } from "drizzle-orm";
import type { Db } from "@/db/client";
import { activityLog, notifications, oauthStates, sessions, stories } from "@/db/schema";
import { logActivity } from "./system";

/**
 * Retention and backups (Australian Privacy Principle 11: keep personal information only as long
 * as needed). Defaults below are conservative and can be changed in one place.
 */
export const RETENTION = {
  deniedStoriesDays: 180,
  readNotificationsDays: 90,
  activityLogDays: 365,
  backupsToKeep: 10,
};

export async function runMaintenance(db: Db) {
  const ago = (d: number) => new Date(Date.now() - d * 86400_000);
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.delete(oauthStates).where(lt(oauthStates.createdAt, ago(1)));
  await db.delete(stories).where(and(eq(stories.status, "denied"), lt(stories.createdAt, ago(RETENTION.deniedStoriesDays))));
  await db.delete(notifications).where(and(eq(notifications.read, true), lt(notifications.createdAt, ago(RETENTION.readNotificationsDays))));
  await db.delete(activityLog).where(and(inArray(activityLog.status, ["ok", "skipped"]), lt(activityLog.createdAt, ago(RETENTION.activityLogDays))));
  const backup = await backupLocalDatabase(db);
  await logActivity(db, "maintenance:daily", "ok", `Retention applied${backup ? `; backup saved to ${backup}` : ""}`);
}

/**
 * Compressed snapshot of the embedded database: nightly, and each time the studio starts (at most every
 * 12 hours), since the nightly one only runs while the studio is open. Hosted Postgres uses the provider's backups.
 */
export async function backupLocalDatabase(db: Db, opts: { reason?: "daily" | "start" } = {}): Promise<string | null> {
  if (process.env.DATABASE_URL) return null;
  const client = (db as unknown as { $client?: { dumpDataDir?: (c?: "gzip") => Promise<Blob> } }).$client;
  if (!client?.dumpDataDir) return null;
  const base = process.env.PGLITE_DIR ? path.dirname(process.env.PGLITE_DIR) : path.join(process.cwd(), ".data");
  const dir = path.join(base, "backups");
  fs.mkdirSync(dir, { recursive: true });
  const local = new Date(Date.now() + 10 * 3600_000).toISOString(); // Brisbane time
  const today = local.slice(0, 10);
  const list = () =>
    fs
      .readdirSync(dir)
      .filter((f) => f.startsWith("sbf-db-") && f.endsWith(".tar.gz"))
      .map((f) => ({ f, t: fs.statSync(path.join(dir, f)).mtimeMs }))
      .sort((a, b) => a.t - b.t);
  let file: string;
  if (opts.reason === "start") {
    const newest = list().at(-1);
    if (newest && Date.now() - newest.t < 12 * 3600_000) return null;
    file = path.join(dir, `sbf-db-${today}-${local.slice(11, 13)}${local.slice(14, 16)}-start.tar.gz`);
  } else {
    file = path.join(dir, `sbf-db-${today}.tar.gz`);
  }
  if (fs.existsSync(file)) return null;
  const blob = await client.dumpDataDir("gzip");
  // Write to a temporary name first, so a stop mid-write never leaves a half backup that looks complete.
  fs.writeFileSync(`${file}.part`, Buffer.from(await blob.arrayBuffer()));
  fs.renameSync(`${file}.part`, file);
  const all = list();
  for (const old of all.slice(0, Math.max(0, all.length - RETENTION.backupsToKeep))) fs.rmSync(path.join(dir, old.f), { force: true });
  return file;
}
