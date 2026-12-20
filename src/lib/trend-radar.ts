import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { trendSignals } from "@/db/schema";
import { aiEnabled, normaliseUrl, structured, webResearch } from "./ai/client";
import { AVA_PERSONA, getAvaConfig, matchKey } from "./ava";
import { slugKey } from "./ava-defaults";
import { createPostSet, DEFAULT_SIZES } from "./design/sets";
import { WorkflowError } from "./workflow";
import { audit, logActivity, notify, type Actor } from "./system";
import { brandBrief } from "./brand/current";

/**
 * Trend radar: Ava scans for emerging social trends twice a day so SBF can join early, in its own voice.
 * Each trend is tracked across scans (first seen, times seen, stage), only kept when a source the search
 * actually returned backs it, and fed into every draft Ava writes while it's live. Nothing is posted
 * automatically: the owner chooses what to act on, and every post still goes through approval.
 */

export const STAGES = ["emerging", "rising", "peaking", "fading"] as const;
export type Stage = (typeof STAGES)[number];
/** A trend not seen for this long is treated as gone. */
export const LIVE_DAYS = 10;

const Signals = z.object({
  signals: z
    .array(
      z.object({
        name: z.string(),
        summary: z.string(),
        whyNow: z.string(),
        stage: z.enum(STAGES),
        fit: z.enum(["high", "medium", "low"]),
        platforms: z.array(z.string()).max(6),
        pillar: z.string(),
        angle: z.string(),
        caution: z.string().nullable(),
        sourceUrls: z.array(z.string()).max(6),
      }),
    )
    .max(12),
});
export type RawSignal = z.infer<typeof Signals>["signals"][number];

const clip = (s: string | null | undefined, n: number) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Trends still in play, best first: live recently, not dismissed, high fit and early stage ahead. */
export async function liveSignals(db: Db, opts: { limit?: number; includeUsed?: boolean } = {}) {
  const since = new Date(Date.now() - LIVE_DAYS * 86400_000);
  const rows = await db
    .select()
    .from(trendSignals)
    .where(and(gte(trendSignals.lastSeen, since), inArray(trendSignals.status, opts.includeUsed === false ? ["new", "seen"] : ["new", "seen", "used"])))
    .orderBy(desc(trendSignals.lastSeen));
  const rank = (s: typeof rows[number]) => (s.fit === "high" ? 0 : 10) + STAGES.indexOf(s.stage as Stage) * 2 + (s.status === "used" ? 20 : 0) - Math.min(s.timesSeen, 5) * 0.5;
  return rows.sort((a, b) => rank(a) - rank(b)).slice(0, opts.limit ?? 50);
}

/** Merge one scan's findings into the radar. Returns how many trends were new. Pure DB logic (testable). */
export async function mergeSignals(db: Db, found: RawSignal[], verifiedSources: Map<string, string>, now = new Date()) {
  const ava = await getAvaConfig(db);
  const existing = await db.select().from(trendSignals);
  const byKey = new Map(existing.map((s) => [s.key, s]));
  const fresh: string[] = [];
  let updated = 0;
  for (const s of found) {
    if (s.fit === "low") continue;
    // Only keep what a real search result backs.
    const sources = s.sourceUrls
      .map((u) => normaliseUrl(u))
      .filter((u, i, all) => verifiedSources.has(u) && all.indexOf(u) === i)
      .map((u) => ({ url: u, title: verifiedSources.get(u) ?? u }));
    if (!sources.length) continue;
    const name = clip(s.name, 90);
    const key = slugKey(name);
    if (!name || !key) continue;
    const values = {
      name,
      summary: clip(s.summary, 400),
      whyNow: clip(s.whyNow, 400),
      stage: s.stage,
      fit: s.fit,
      platforms: s.platforms.map((p) => clip(p, 30).toLowerCase()).filter(Boolean),
      pillar: matchKey(s.pillar, ava.pillars),
      angle: clip(s.angle, 400),
      caution: clip(s.caution, 300) || null,
      lastSeen: now,
    };
    const prev = byKey.get(key);
    if (prev) {
      const merged = [...prev.sources, ...sources.filter((x) => !prev.sources.some((p) => p.url === x.url))].slice(0, 10);
      await db.update(trendSignals).set({ ...values, sources: merged, timesSeen: prev.timesSeen + 1 }).where(eq(trendSignals.id, prev.id));
      updated++;
    } else {
      await db.insert(trendSignals).values({ key, ...values, sources, firstSeen: now });
      byKey.set(key, { key } as (typeof existing)[number]);
      fresh.push(name);
    }
  }
  return { fresh, updated };
}

/** The scheduled scan: search the last few days, structure what's emerging, verify sources, merge. */
export async function runTrendRadar(db: Db) {
  if (!aiEnabled()) {
    await logActivity(db, "ava:radar", "skipped", "Needs the Anthropic key. The trend radar starts when it's added.");
    return { skipped: true };
  }
  const ava = await getAvaConfig(db);
  const tracking = await liveSignals(db, { limit: 20 });
  const system = `${await brandBrief(db)}\n\n${AVA_PERSONA}`;
  const { notes, hits } = await webResearch({
    system,
    prompt: `Scan the last 72 hours for EMERGING social media trends that Simply Being Female (women 28 to 55, Australia first, then UK and US) could join early, before they peak.
Look across TikTok, Instagram Reels, Threads, Pinterest, LinkedIn, X and YouTube Shorts for: new formats and post styles, rising sounds or audio memes, catchphrases and memes, hashtags starting to climb, conversations women are starting to have, and creator-led movements. Also note platform feature launches that open a new way to post.
Favour things that are early or rising, not already everywhere. Note who is driving each one, where, and the evidence it's growing (dates, creator posts, press, platform trend pages).
${tracking.length ? `Already tracking (report on these only if their momentum has changed): ${tracking.map((t) => t.name).join("; ")}.` : ""}
Do not speculate: only report what the search shows.`,
    maxSearches: 12,
    effort: "high",
  });
  const verified = new Map(hits.map((h) => [normaliseUrl(h.url), h.title || h.url]));
  const out = await structured({
    schema: Signals,
    system,
    task: `From these notes, list emerging and rising social trends for Simply Being Female. For each: a short name; what it is; why now (the evidence); stage (emerging, rising, peaking or fading); fit for SBF (high, medium or low, judged against the brand brief: low if it clashes with the voice, mocks women, is mean-spirited, or depends on a sensitive event); platforms; the best-fitting pillar from this list: ${ava.pillars.map((p) => `${p.key} (${p.label})`).join(", ")}; an angle saying exactly how SBF could join in its own voice; a caution if there is any brand, safety or sensitivity risk (otherwise null); and the source URLs from the notes. Only include what the notes support.`,
    input: notes,
    effort: "medium",
    maxTokens: 8000,
  });
  const { fresh, updated } = await mergeSignals(db, out.signals, verified);
  await logActivity(db, "ava:radar", "ok", `${fresh.length} new, ${updated} updated, ${out.signals.length - fresh.length - updated} not kept (low fit or no verified source)`);
  if (fresh.length) await notify(db, "trend_spotted", fresh.length === 1 ? `New trend spotted: ${fresh[0]}` : `${fresh.length} new trends spotted`, fresh.join(" · "), "/ava#radar");
  return { ok: true, fresh: fresh.length, updated };
}

/** Lines for Ava's prompt so every draft knows what's emerging right now. */
export async function radarGuidance(db: Db, limit = 5): Promise<string> {
  const live = (await liveSignals(db, { limit: limit * 2 })).filter((s) => s.stage !== "fading").slice(0, limit);
  if (!live.length) return "";
  return `EMERGING RIGHT NOW (Ava's trend radar). Join in only where it genuinely fits the post and SBF's voice; never force it:
${live.map((s) => `- ${s.name} (${s.stage}, ${s.platforms.join("/") || "social"}): ${s.summary} SBF angle: ${s.angle}${s.caution ? ` Caution: ${s.caution}` : ""}`).join("\n")}`;
}

/** Mark trends as looked at, used or dismissed. */
export async function setSignalStatus(db: Db, actor: Actor, id: string, status: "seen" | "used" | "dismissed" | "new") {
  const s = await db.query.trendSignals.findFirst({ where: eq(trendSignals.id, id) });
  if (!s) throw new WorkflowError("Trend not found.");
  await db.update(trendSignals).set({ status }).where(eq(trendSignals.id, id));
  await audit(db, actor, `trend.${status}`, "trend_signal", id, s.name);
}

/** Draft a post set that joins a trend, in SBF's voice. Returns the set id. */
export async function draftFromSignal(db: Db, actor: Actor, id: string, sizes: string[] = DEFAULT_SIZES) {
  const s = await db.query.trendSignals.findFirst({ where: eq(trendSignals.id, id) });
  if (!s) throw new WorkflowError("Trend not found.");
  const clean = (t: string) => t.replace(/:/g, " -");
  const prompt = [
    clean(s.angle),
    `Joining the trend "${clean(s.name)}" (${clean(s.summary)}), in Simply Being Female's own voice.`,
    s.caution ? `Take care. ${clean(s.caution)}` : "",
    "Use [placeholders] for any real detail you don't have.",
  ]
    .filter(Boolean)
    .join("\n\n");
  const setId = await createPostSet(db, actor, { prompt, sizes, plan: { pillar: s.pillar } });
  await db.update(trendSignals).set({ status: "used", setId }).where(eq(trendSignals.id, id));
  await audit(db, actor, "trend.draft", "trend_signal", id, setId);
  return setId;
}
