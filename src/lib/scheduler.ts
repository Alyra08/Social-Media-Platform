import cron from "node-cron";
import { getDb } from "@/db";
import { JOBS, runJob, type JobName } from "./jobs";
import { ensureSeed } from "./seed";
import { backupLocalDatabase } from "./maintenance";
import { rerenderProposedDesigns } from "./design/engine";

const g = globalThis as unknown as { __sbfScheduler?: boolean };

export async function startScheduler() {
  if (g.__sbfScheduler) return;
  g.__sbfScheduler = true;
  const db = await getDb();
  // A restore point each time the studio starts (at most every 12 hours).
  void backupLocalDatabase(db, { reason: "start" })
    .then((f) => f && console.log(`[sbf] local database backed up to ${f}`))
    .catch((e) => console.error("[sbf] start-up backup failed:", e));
  await ensureSeed(db);
  await rerenderProposedDesigns(db).catch(() => 0);
  for (const [name, job] of Object.entries(JOBS) as [JobName, (typeof JOBS)[JobName]][]) {
    cron.schedule(job.cron, () => void runJob(db, name), { timezone: "Australia/Brisbane", name });
  }
  console.log(`[sbf] automation scheduler started: ${Object.keys(JOBS).length} jobs (Australia/Brisbane)`);
}
