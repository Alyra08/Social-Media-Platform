import { and, desc, eq, inArray, like } from "drizzle-orm";
import type { Db } from "@/db/client";
import { activityLog, auditLog, notifications, settings } from "@/db/schema";
import { DEFAULT_CONTENT_TYPES, DEFAULT_PILLARS, type ContentType, type Pillar } from "./ava-defaults";
import { FIRST_PEOPLE, type Person } from "./people";
import type { AdTrial } from "./widen-plan";
import type { OwnWord } from "./human";
import type { Guest } from "./podcast";
import type { KindWeek, MoneyPlan } from "./strategy-plan";

export type Actor = { id?: string | null; email: string; role?: string };
export const SYSTEM: Actor = { id: null, email: "system", role: "system" };

export async function logActivity(db: Db, job: string, status: "started" | "ok" | "failed" | "skipped", detail?: string) {
  await db.insert(activityLog).values({ job, status, detail: detail?.slice(0, 4000) });
}

/** True when the last research run stopped because the AI credit ran out. Clears itself after the next run that works. */
export async function aiCreditOut(db: Db): Promise<boolean> {
  const [last] = await db
    .select({ status: activityLog.status, detail: activityLog.detail })
    .from(activityLog)
    .where(and(like(activityLog.job, "research:%"), inArray(activityLog.status, ["ok", "failed"])))
    .orderBy(desc(activityLog.createdAt))
    .limit(1);
  return last?.status === "failed" && /credit (balance|has run out)/i.test(last.detail ?? "");
}

export async function audit(db: Db, actor: Actor, action: string, subjectType: string, subjectId?: string | null, detail?: string) {
  await db.insert(auditLog).values({
    userId: actor.id ?? null,
    actor: actor.email,
    action,
    subjectType,
    subjectId: subjectId ?? null,
    detail,
  });
}

export type NotificationKind =
  | "research_ready"
  | "breaking_story"
  | "brief_ready"
  | "content_awaiting"
  | "design_awaiting"
  | "post_scheduled"
  | "post_published"
  | "publish_failed"
  | "manual_publish_needed"
  | "interaction"
  | "report_ready"
  | "trend_spotted"
  | "system";

const ATTENTION: NotificationKind[] = [
  "breaking_story",
  "content_awaiting",
  "design_awaiting",
  "publish_failed",
  "manual_publish_needed",
  "interaction",
  "research_ready",
  "brief_ready",
  "trend_spotted",
];

export async function notify(db: Db, kind: NotificationKind, title: string, body?: string, link?: string) {
  const prefs = await getSetting(db, "notificationPreferences", DEFAULT_SETTINGS.notificationPreferences);
  if (prefs[kind] === false) return;
  await db.insert(notifications).values({ kind, title, body, link, requiresAttention: ATTENTION.includes(kind) });
}

export const DEFAULT_SETTINGS = {
  timezone: "Australia/Brisbane",
  researchCron: "0 6 * * *",
  breakingCheckCron: "0 9,12,15,18 * * *",
  publishCheckCron: "* * * * *",
  maxPostsPerDayPerPlatform: 2,
  minHoursBetweenSimilarTopics: 48,
  autoReplyEnabled: false, // must be explicitly enabled by the owner
  autoReplyCategories: ["positive"] as string[],
  aiModel: "claude-opus-5-6",
  storiesPerRun: 10,
  editorialBalance: {
    "social-issues": 30,
    relationships: 20,
    motherhood: 15,
    confidence: 15,
    style: 10,
    humour: 5,
    "positive-stories": 5,
  } as Record<string, number>,
  notificationPreferences: {} as Partial<Record<NotificationKind, boolean>>,
  automationEnabled: true,
  // Ava, the caption specialist: all editable on Ava's page.
  avaPillars: DEFAULT_PILLARS as Pillar[],
  avaContentTypes: DEFAULT_CONTENT_TYPES as ContentType[],
  avaInstructions: "" as string,
  // Strategy page: ticked steps and the owner's own money plan (none until they save it).
  strategy: { done: [] } as { done: string[]; money?: MoneyPlan; kind?: KindWeek; page?: import("./year-page").YearPage },
  // The daily check against the web, newest first, and what the owner did with each finding.
  alignment: { checks: [], status: {} } as { checks: import("./alignment-start").Check[]; status: Record<string, "done" | "dismissed"> },
  // Reels page: lines, scripts and captions kept for later.
  ideas: [] as import("./ideas").Idea[],
  // Reels page: openings being tried on a post that landed, and what happened after three days.
  tests: [] as import("./again").Test[],
  // What resonates: her own posts and ones she's seen, with only the numbers that can really be seen.
  results: [] as import("./resonates").Entry[],
  // Concept Centre: people who feel like SBF. The owner keeps adding to it.
  people: FIRST_PEOPLE,
  // Good men she adds herself.
  goodMen: [] as Person[],
  podcastGuests: [] as Guest[],
  // Human touch: phrases she really says, for Ava to learn the rhythm from.
  ownWords: [] as OwnWord[],
  // Widen the circle: what's in place before paying for ads, and the ads she has tried.
  adReady: [] as string[],
  adTrials: [] as AdTrial[],
  // Brand Deals: brands she adds herself, and where each one is up to.
  brandDeals: { own: [], stages: {} } as import("./brand-deals-start").BrandDeals,
  // Get published page: where a story has been sent or published, by outlet id.
  outlets: {} as Record<string, "sent" | "published">,
  // Your profile page: which of the twelve checks are done.
  profileChecks: [] as string[],
  // Analytics data sources: when each was last pulled in, and when the last full sync ran.
  dataSourceSyncs: {} as Record<string, string>,
  analyticsSyncedAt: "" as string,
  // Public website footer: all editable in Settings. Empty fields are simply not shown.
  siteFooter: {
    headline: "Come as you are. Leave louder.",
    emphasis: "Leave louder.",
    subline: "A space for the unapologetically fierce, beautifully imperfect woman.",
    email: "",
    location: "",
    instagram: "",
    tiktok: "",
    facebook: "",
    linkedin: "",
    youtube: "",
    pinterest: "",
    threads: "",
  } as Record<string, string>,
};
export type Settings = typeof DEFAULT_SETTINGS;

export async function getSetting<K extends keyof Settings>(db: Db, key: K, fallback?: Settings[K]): Promise<Settings[K]> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, key) });
  return (row?.value as Settings[K]) ?? fallback ?? DEFAULT_SETTINGS[key];
}

export async function getAllSettings(db: Db): Promise<Settings> {
  const rows = await db.select().from(settings);
  const out = { ...DEFAULT_SETTINGS } as Record<string, unknown>;
  for (const r of rows) out[r.key] = r.value;
  return out as Settings;
}

export async function setSetting<K extends keyof Settings>(db: Db, key: K, value: Settings[K]) {
  await db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}
