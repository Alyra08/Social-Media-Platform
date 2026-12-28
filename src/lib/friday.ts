import { and, eq, gte, inArray, lt, lte, notInArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { interactions, posts } from "@/db/schema";
import { logActivity, notify } from "./system";

const DAY = 86400_000;
const n = (x: number, one: string, many = `${one}s`) => `${x} ${x === 1 ? one : many}`;

/** The week closed in a few plain sentences, from what's really in the studio. Test accounts don't count. */
export async function fridayWrapUp(db: Db, now = new Date()): Promise<string[]> {
  const from = new Date(now.getTime() - 7 * DAY);
  const [out, replied, waiting, ahead] = await Promise.all([
    db.select({ id: posts.id }).from(posts).where(and(eq(posts.status, "published"), eq(posts.isDemo, false), gte(posts.publishedAt, from), lte(posts.publishedAt, now))),
    db.select({ id: interactions.id }).from(interactions).where(and(eq(interactions.isSandbox, false), gte(interactions.repliedAt, from), lte(interactions.repliedAt, now))),
    db.select({ id: interactions.id }).from(interactions).where(and(eq(interactions.isSandbox, false), inArray(interactions.status, ["new", "drafted"]))),
    db.select({ at: posts.scheduledAt }).from(posts).where(and(gte(posts.scheduledAt, now), lt(posts.scheduledAt, new Date(now.getTime() + 7 * DAY)), notInArray(posts.status, ["denied", "archived", "published"]))),
  ]);
  const days = new Set(ahead.map((p) => new Date(p.at!.getTime() + 10 * 3600_000).toISOString().slice(0, 10))).size;
  return [
    out.length ? `${n(out.length, "post")} went out this week.` : "Nothing went out this week, and that's allowed.",
    ...(replied.length ? [`You answered ${n(replied.length, "message")}.`] : []),
    ...(waiting.length ? [`${n(waiting.length, "message")} can wait until Tuesday, unless one of them is hurting.`] : []),
    days ? `${n(days, "day")} next week already ${days === 1 ? "has" : "have"} something planned.` : "Next week is open.",
    "Close the laptop.",
  ];
}

export async function runFridayWrapUp(db: Db) {
  const lines = await fridayWrapUp(db);
  await notify(db, "system", "Your week, wrapped up", lines.join(" "), "/planner?view=list");
  await logActivity(db, "review:friday", "ok", lines.join(" "));
}
