import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { eventRsvps, events, interactions, postMetrics, posts, subscribers } from "@/db/schema";
import { getSetting, setSetting } from "./system";
import { cleanYearPage, type YearPage } from "./year-page";
import { cleanMoney, isKindness, kindThisWeek, TASK_IDS, withAvaStrategy, type MoneyPlan } from "./strategy-plan";

/** What the owner has saved: ticked steps and their own numbers (null until they save the money plan). */
export async function getStrategy(db: Db, now = new Date()): Promise<{ done: string[]; kind: string[]; money: MoneyPlan; isExample: boolean; page: YearPage }> {
  const s = await getSetting(db, "strategy");
  return { done: (s.done ?? []).filter((id) => TASK_IDS.has(id)), kind: kindThisWeek(s.kind, now).done, money: cleanMoney(s.money), isExample: !s.money, page: cleanYearPage(s.page) };
}

export async function setTaskDone(db: Db, id: string, done: boolean) {
  if (!TASK_IDS.has(id)) throw new Error("That step isn't in the strategy.");
  const s = await getSetting(db, "strategy");
  const set = new Set(s.done ?? []);
  if (done) set.add(id);
  else set.delete(id);
  await setSetting(db, "strategy", { ...s, done: [...set] });
}

/** Tick or untick one kindness for this week only. */
export async function setKindDone(db: Db, id: string, done: boolean, now = new Date()) {
  if (!isKindness(id)) throw new Error("That isn't one of the weekly kindnesses.");
  const s = await getSetting(db, "strategy");
  const { week, done: ticked } = kindThisWeek(s.kind, now);
  const rest = ticked.filter((x) => x !== id);
  await setSetting(db, "strategy", { ...s, kind: { week, done: done ? [...rest, id] : rest } });
}

export async function saveMoney(db: Db, input: unknown) {
  const s = await getSetting(db, "strategy");
  await setSetting(db, "strategy", { ...s, money: cleanMoney(input) });
}

/** Save the owner's answers for the year. */
export async function saveYearPage(db: Db, input: unknown) {
  const s = await getSetting(db, "strategy");
  await setSetting(db, "strategy", { ...s, page: cleanYearPage(input) });
}

/** Add (or refresh) the strategy in Ava's extra instructions, keeping whatever the owner wrote there. */
export async function giveStrategyToAva(db: Db) {
  const next = withAvaStrategy(await getSetting(db, "avaInstructions"));
  // Ava's instructions hold 4,000 characters; cutting the owner's words silently would be worse than stopping.
  if (next.length > 4000) throw new Error("Ava's instructions are nearly full. Shorten them on Ava's page, then try again.");
  await setSetting(db, "avaInstructions", next);
}

export type Measures = {
  readers: number;
  cameBack: number;
  attended: number;
  replied: number;
  published: number;
  /** Shares and saves for every 1,000 people reached, last 30 days. Null until there is real reach. */
  sharesPer1000: number | null;
  savesPer1000: number | null;
};

/** Live measures from real activity only: sandbox and sample data never count. */
export async function strategyMeasures(db: Db, now = new Date()): Promise<Measures> {
  const since = new Date(now.getTime() - 30 * 86400_000);
  const n = sql<number>`count(*)::int`;
  const [[r], rsvps, [rep], pub] = await Promise.all([
    db.select({ n }).from(subscribers).where(eq(subscribers.status, "confirmed")),
    db
      .select({ email: eventRsvps.email, eventId: eventRsvps.eventId })
      .from(eventRsvps)
      .innerJoin(events, eq(events.id, eventRsvps.eventId))
      .where(and(eq(eventRsvps.status, "going"), eq(events.status, "published"), lt(events.startsAt, now))),
    db.select({ n }).from(interactions).where(and(eq(interactions.status, "replied"), eq(interactions.isSandbox, false), gte(interactions.repliedAt, since))),
    db.select({ id: posts.id }).from(posts).where(and(eq(posts.status, "published"), eq(posts.isDemo, false), gte(posts.publishedAt, since))),
  ]);

  const visits = new Map<string, Set<string>>();
  for (const x of rsvps) {
    const e = x.email.trim().toLowerCase();
    visits.set(e, (visits.get(e) ?? new Set()).add(x.eventId));
  }

  const metrics = pub.length
    ? await db
        .select()
        .from(postMetrics)
        .where(and(eq(postMetrics.isSandbox, false), inArray(postMetrics.postId, pub.map((p) => p.id))))
        .orderBy(desc(postMetrics.capturedAt))
    : [];
  // Metrics are running totals, so only the newest reading of each post counts.
  const latest = new Map<string, (typeof metrics)[number]>();
  for (const m of metrics) if (!latest.has(m.postId)) latest.set(m.postId, m);
  const sum = (k: "reach" | "shares" | "saves") => [...latest.values()].reduce((a, m) => a + m[k], 0);
  const reach = sum("reach");
  const per = (v: number) => (reach ? Math.round((v / reach) * 10_000) / 10 : null);

  return {
    readers: r?.n ?? 0,
    attended: visits.size,
    cameBack: [...visits.values()].filter((v) => v.size > 1).length,
    replied: rep?.n ?? 0,
    published: pub.length,
    sharesPer1000: per(sum("shares")),
    savesPer1000: per(sum("saves")),
  };
}
