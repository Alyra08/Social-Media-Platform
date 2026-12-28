import { and, eq, gte, lt, notInArray, or } from "drizzle-orm";
import type { Db } from "@/db/client";
import { posts } from "@/db/schema";
import { DEFAULT_SETTINGS, getSetting } from "./system";

export const POSTS_A_WEEK = 4;

const DAY = 86400_000;
const TEN = 10 * 3600_000; // Brisbane, all year round
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** One week, with how many posts sit on each day from Monday. */
export type Week = { start: string; posts: number; days: number[] };

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

/** Every Monday whose week touches the year. */
export function weeksOf(year: number): string[] {
  const jan1 = Date.UTC(year, 0, 1);
  const monday = jan1 - ((new Date(jan1).getUTCDay() + 6) % 7) * DAY;
  const out: string[] = [];
  for (let t = monday; t <= Date.UTC(year, 11, 31); t += 7 * DAY) out.push(iso(t));
  return out;
}

/** The plan starts on the last days of December 2026, so until then the year shown is 2027. */
export const yearShown = (now: Date) => Math.max(2027, new Date(now.getTime() + TEN).getUTCFullYear());

export async function yearMoment(db: Db, now = new Date()) {
  const year = yearShown(now);
  const starts = weeksOf(year);
  const from = new Date(Date.parse(starts[0]) - TEN);
  const to = new Date(Date.parse(starts.at(-1)!) + 7 * DAY - TEN);
  const inYear = (c: typeof posts.scheduledAt | typeof posts.publishedAt) => and(gte(c, from), lt(c, to));
  const [rows, target] = await Promise.all([
    db
      .select({ id: posts.id, hook: posts.hook, s: posts.scheduledAt, p: posts.publishedAt, category: posts.category })
      .from(posts)
      .where(and(eq(posts.isDemo, false), notInArray(posts.status, ["denied", "archived"]), or(inYear(posts.scheduledAt), inYear(posts.publishedAt)))),
    getSetting(db, "editorialBalance", DEFAULT_SETTINGS.editorialBalance),
  ]);
  const count = new Map(starts.map((s) => [s, [0, 0, 0, 0, 0, 0, 0]]));
  const topics = new Map<string, number>();
  const today = iso(now.getTime() + TEN);
  const current = starts.filter((s) => s <= today).at(-1) ?? starts[0];
  const named: { id: string; title: string; at: number }[] = [];
  for (const r of rows) {
    const at = (r.p ?? r.s)!.getTime() + TEN;
    const day = Math.floor((at - Date.parse(starts[0])) / DAY);
    const week = count.get(iso(Math.floor(day / 7) * 7 * DAY + Date.parse(starts[0])));
    if (!week) continue;
    week[day % 7]++;
    if (iso(at) >= current && iso(at) < iso(Date.parse(current) + 7 * DAY)) named.push({ id: r.id, title: r.hook || "Untitled post", at });
    topics.set(r.category, (topics.get(r.category) ?? 0) + 1);
  }
  const total = [...topics.values()].reduce((a, b) => a + b, 0);
  const goal = Object.values(target).reduce((a, b) => a + b, 0) || 1;
  return {
    year,
    today,
    current,
    weeks: [...count].map(([start, days]): Week => ({ start, posts: sum(days), days })),
    thisWeek: sum(count.get(current) ?? []),
    // This week's posts by name, soonest first.
    names: named.sort((a, b) => a.at - b.at).map((p) => ({ id: p.id, title: p.title, date: iso(p.at) })),
    total,
    // What she's really planned once there's anything to show, beside what she's aiming for.
    mix: Object.entries(target).map(([category, t]) => ({ category, aim: Math.round((t / goal) * 100), now: total ? Math.round(((topics.get(category) ?? 0) / total) * 100) : null })),
  };
}
export type YearMoment = Awaited<ReturnType<typeof yearMoment>>;
