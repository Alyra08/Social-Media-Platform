import { and, eq, gte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { posts } from "@/db/schema";
import { BRANDS, type BrandDeals, OWN_MAX, type Stage, STAGES } from "./brand-deals-start";
import { cleanLink } from "./concept-store";
import { getSetting, setSetting } from "./system";

export const getBrandDeals = (db: Db): Promise<BrandDeals> => getSetting(db, "brandDeals");

const text = (v: unknown, max: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function addBrand(db: Db, input: { name: string; link?: string; why?: string }): Promise<void> {
  const name = text(input.name, 80);
  if (!name) throw new Error("Write the brand's name.");
  const now = await getBrandDeals(db);
  if ([...BRANDS, ...now.own].some((b) => plain(b.name) === plain(name))) throw new Error(`${name} is already on the list.`);
  if (now.own.length >= OWN_MAX) throw new Error(`That's ${OWN_MAX} of your own already. Take one off first.`);
  await setSetting(db, "brandDeals", { ...now, own: [...now.own, { id: crypto.randomUUID(), name, link: cleanLink(input.link), why: text(input.why, 400) || undefined }] });
}

export async function dropBrand(db: Db, id: string): Promise<void> {
  const now = await getBrandDeals(db);
  const { [id]: _gone, ...stages } = now.stages;
  void _gone;
  await setSetting(db, "brandDeals", { own: now.own.filter((b) => b.id !== id), stages });
}

export async function setStage(db: Db, id: string, stage: Stage | null): Promise<void> {
  const now = await getBrandDeals(db);
  if (![...BRANDS, ...now.own].some((b) => b.id === id)) throw new Error("That brand isn't on the list any more. Refresh the page.");
  if (stage && !Object.hasOwn(STAGES, stage)) throw new Error("Choose one from the list.");
  const stages = { ...now.stages };
  if (stage) stages[id] = stage;
  else delete stages[id];
  await setSetting(db, "brandDeals", { ...now, stages });
}

/** How many of the last four weeks had at least three posts out, newest week first. */
export async function steadyWeeks(db: Db, now = new Date()): Promise<number[]> {
  const week = 7 * 86400_000;
  const rows = await db.select({ at: posts.publishedAt }).from(posts).where(and(eq(posts.status, "published"), eq(posts.isDemo, false), gte(posts.publishedAt, new Date(now.getTime() - 4 * week))));
  const counts = [0, 0, 0, 0];
  for (const r of rows) {
    const i = r.at ? Math.floor((now.getTime() - r.at.getTime()) / week) : -1;
    if (i >= 0 && i < 4) counts[i]++;
  }
  return counts;
}
