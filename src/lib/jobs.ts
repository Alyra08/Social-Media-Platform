import { and, eq, inArray, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { jobLocks, posts, stories } from "@/db/schema";
import { runResearch } from "./research";
import { publishDue } from "./publishing";
import { syncInteractions } from "./community";
import { generateReport } from "./analytics";
import { syncAllAnalytics } from "./data-sources";
import { refreshExpiringTokens } from "./integrations/registry";
import { runMaintenance } from "./maintenance";
import { runNewsletterJob } from "./newsletter";
import { runAvaTrendResearch } from "./ava";
import { runTrendRadar } from "./trend-radar";
import { runFridayWrapUp } from "./friday";
import { runAlignmentCheck } from "./alignment";
import { getSetting, logActivity, notify } from "./system";

/**
 * Automation engine: named jobs with schedules (Brisbane time), a DB lock so a job never
 * runs twice concurrently (even across multiple app instances), and an activity log entry
 * for every run. Event-triggered steps (approval → brief → content → design) live in workflow.ts.
 */
export type JobName =
  | "research:daily"
  | "research:breaking"
  | "publish:due"
  | "community:sync"
  | "analytics:sync"
  | "tokens:refresh"
  | "review:daily"
  | "review:friday"
  | "report:weekly"
  | "report:monthly"
  | "report:quarterly"
  | "competitors:weekly"
  | "maintenance:daily"
  | "newsletter:send"
  | "ava:trends"
  | "ava:radar"
  | "alignment:daily";

export const JOBS: Record<JobName, { cron: string; description: string; run: (db: Db) => Promise<unknown> }> = {
  "research:daily": { cron: "0 6 * * *", description: "Daily research sweep at 6:00 am Brisbane", run: (db) => runResearch(db, "daily") },
  "research:breaking": { cron: "0 9,12,15,18 * * *", description: "Breaking-news and viral-conversation check", run: (db) => runResearch(db, "breaking") },
  "publish:due": { cron: "* * * * *", description: "Publish approved posts that are due", run: publishDue },
  "community:sync": { cron: "*/15 * * * *", description: "Pull comments, mentions and messages", run: syncInteractions },
  "analytics:sync": { cron: "*/30 * * * *", description: "Pull analytics from every connected source (posts, accounts, audience, ads, website)", run: syncAllAnalytics },
  "tokens:refresh": { cron: "0 */4 * * *", description: "Refresh expiring account tokens", run: refreshExpiringTokens },
  "review:daily": { cron: "0 8 * * *", description: "Outstanding approvals, upcoming posts and failures", run: dailyReview },
  "review:friday": { cron: "0 16 * * 5", description: "Friday wrap-up: what went out, who you answered and what can wait (4:00 pm)", run: runFridayWrapUp },
  "report:weekly": { cron: "0 7 * * 1", description: "Weekly performance report (Mondays)", run: (db) => generateReport(db, "weekly") },
  "report:monthly": { cron: "0 7 1 * *", description: "Monthly analytics report", run: (db) => generateReport(db, "monthly") },
  "report:quarterly": { cron: "0 7 1 1,4,7,10 *", description: "Quarterly performance review", run: (db) => generateReport(db, "quarterly") },
  "competitors:weekly": { cron: "0 7 * * 1", description: "Brands to learn from: reviewed only when you press the button, because each review uses AI credit", run: (db) => logActivity(db, "competitors:weekly", "skipped", "Runs from the Competitors page when you ask") },
  "maintenance:daily": { cron: "30 2 * * *", description: "Data retention clean-up and local database backup", run: runMaintenance },
  "newsletter:send": { cron: "*/5 * * * *", description: "Send newsletter confirmations and queued Sunday notes", run: runNewsletterJob },
  "ava:trends": { cron: "30 6 * * 1", description: "Ava's weekly social media trend and platform-change research (Mondays)", run: runAvaTrendResearch },
  "ava:radar": { cron: "15 7,15 * * *", description: "Ava's trend radar: scans for emerging social trends twice a day (7:15 am and 3:15 pm)", run: runTrendRadar },
  "alignment:daily": { cron: "45 6 * * *", description: "Daily check of the plan and posts against credible sources on the web (6:45 am, or when you next open the studio)", run: (db) => runAlignmentCheck(db) },
};

export async function runJob(db: Db, name: JobName, opts: { force?: boolean } = {}) {
  if (!opts.force && !(await getSetting(db, "automationEnabled"))) return { skipped: true };
  const lockMs = name === "publish:due" ? 55_000 : 30 * 60_000;
  const now = new Date();
  // Acquire lock atomically.
  const acquired = await db
    .insert(jobLocks)
    .values({ name, lockedUntil: new Date(now.getTime() + lockMs) })
    .onConflictDoUpdate({ target: jobLocks.name, set: { lockedUntil: new Date(now.getTime() + lockMs) }, setWhere: lt(jobLocks.lockedUntil, now) })
    .returning();
  if (!acquired.length) return { skipped: true, reason: "already running" };
  try {
    const result = await JOBS[name].run(db);
    await db.update(jobLocks).set({ lockedUntil: new Date(0), lastRunAt: new Date() }).where(eq(jobLocks.name, name));
    return { ok: true, result };
  } catch (e) {
    await db.update(jobLocks).set({ lockedUntil: new Date(0), lastRunAt: new Date() }).where(eq(jobLocks.name, name));
    await logActivity(db, name, "failed", e instanceof Error ? e.message : String(e));
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Early jobs that cost nothing, and the Brisbane hour each is due. The paid ones are never caught up without being asked. */
const CATCH_UP: [JobName, number][] = [
  ["review:daily", 8],
  ["maintenance:daily", 2.5],
];
let lastLook = 0;

/** The studio is rarely open at 2:30 or 8 am, so opening it later in the day runs what was missed, once. */
export async function catchUp(db: Db, now = new Date(), force = false) {
  if (!force && now.getTime() - lastLook < 10 * 60_000) return;
  lastLook = now.getTime();
  const brisbane = (d: Date) => new Date(d.getTime() + 10 * 3600_000);
  const day = (d: Date) => brisbane(d).toISOString().slice(0, 10);
  const hour = brisbane(now).getUTCHours() + brisbane(now).getUTCMinutes() / 60;
  for (const [name, due] of CATCH_UP) {
    if (hour < due) continue;
    const lock = await db.query.jobLocks.findFirst({ where: eq(jobLocks.name, name) });
    if (!lock?.lastRunAt || day(lock.lastRunAt) < day(now)) await runJob(db, name);
  }
}

async function dailyReview(db: Db) {
  const count = async (statuses: string[]) => (await db.select({ n: sql<number>`count(*)::int` }).from(posts).where(inArray(posts.status, statuses)))[0].n;
  const pendingStories = (await db.select({ n: sql<number>`count(*)::int` }).from(stories).where(eq(stories.status, "pending")))[0].n;
  const awaitingContent = await count(["awaiting_content", "revision_requested"]);
  const awaitingDesign = await count(["awaiting_design"]);
  const failed = await count(["failed"]);
  const manual = await count(["manual_required"]);
  const upcoming = (
    await db
      .select({ n: sql<number>`count(*)::int` })
      .from(posts)
      .where(and(eq(posts.status, "scheduled"), lt(posts.scheduledAt, new Date(Date.now() + 86400_000))))
  )[0].n;
  const lines = [
    pendingStories && `${pendingStories} stories to review`,
    awaitingContent && `${awaitingContent} posts awaiting content approval`,
    awaitingDesign && `${awaitingDesign} posts awaiting design approval`,
    upcoming && `${upcoming} posts going out in the next 24 hours`,
    manual && `${manual} posts ready to publish manually`,
    failed && `${failed} publishing failures to look at`,
  ].filter(Boolean);
  if (lines.length) await notify(db, failed ? "publish_failed" : "system", "Your morning summary", lines.join(". ") + ".", "/");
  await logActivity(db, "review:daily", "ok", lines.join("; ") || "Nothing outstanding");
}
