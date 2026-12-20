import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/db/client";
import { bankItems, contentBanks, posts } from "@/db/schema";
import { aiEnabled, structured } from "./ai/client";
import { avaGuidance, getAvaConfig, type ContentType, type Pillar } from "./ava";
import { createPostSet, scheduleSetAtBestTimes, sendSetForApproval } from "./design/sets";
import { sizeByKey } from "./design/presets";
import { WorkflowError } from "./workflow";
import { audit, type Actor } from "./system";
import { brandBrief } from "./brand/current";

/**
 * Content bank: plan and draft weeks of evergreen posts ahead of time, so posting keeps a steady
 * rhythm while daily news posts are added on top.
 *
 * 1. Plan: ideas spread across the weeks, balanced to Ava's pillar targets, rotating content types.
 * 2. Draft: each idea becomes a post set (one post and design per chosen size), with provisional
 *    times inside its own week that don't collide with other drafts.
 * 3. Approve: the normal content and design approval applies to every post; nothing skips it.
 * 4. Schedule: approved posts keep their planned slot (or get the next best one) and publish then.
 */

export const BANK_LIMITS = { minWeeks: 1, maxWeeks: 12, minPerWeek: 1, maxPerWeek: 14, maxSizes: 6 } as const;

/** Content types that need real details the bank can't know ahead (dates, members' consent). */
const NEEDS_REAL_DETAILS = new Set(["event-invite", "spotlight"]);

const DAY_MS = 86400_000;
const TZ_OFFSET_MS = 10 * 3600_000; // Brisbane, no daylight saving

/** Monday 00:00 Brisbane of the week containing `d`. */
export function mondayOf(d: Date): Date {
  const local = new Date(d.getTime() + TZ_OFFSET_MS);
  const dow = (local.getUTCDay() + 6) % 7; // Monday = 0
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - dow) - TZ_OFFSET_MS);
}

/** Days of the week (0 = Monday) for n ideas, spread as evenly as possible. Up to two a day. */
export function spreadDays(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(Math.floor((i * 7) / n) % 7);
  return out;
}

/** How many ideas each pillar gets, from its target share (largest remainder, so totals match). */
export function pillarQuotas(pillars: Pillar[], total: number): Map<string, number> {
  // No targets set at all: share equally.
  const weight = (p: Pillar) => (pillars.some((x) => x.target > 0) ? Math.max(0, p.target) : 1);
  const sum = pillars.reduce((a, p) => a + weight(p), 0);
  const raw = pillars.map((p) => ({ key: p.key, exact: (total * weight(p)) / sum }));
  const out = new Map(raw.map((r) => [r.key, Math.floor(r.exact)]));
  let left = total - [...out.values()].reduce((a, b) => a + b, 0);
  for (const r of [...raw].sort((a, b) => (b.exact % 1) - (a.exact % 1))) {
    if (left <= 0) break;
    out.set(r.key, (out.get(r.key) ?? 0) + 1);
    left--;
  }
  return out;
}

/** Order pillar slots so each pillar is spread through the plan rather than bunched together. */
export function interleave(quotas: Map<string, number>): string[] {
  const slots: { key: string; pos: number }[] = [];
  for (const [key, q] of quotas) for (let i = 0; i < q; i++) slots.push({ key, pos: (i + 0.5) / q });
  return slots.sort((a, b) => a.pos - b.pos || a.key.localeCompare(b.key)).map((s) => s.key);
}

export type PlannedIdea = { week: number; day: number; pillar: string; contentType: string; title: string; angle: string };

/** The skeleton of a plan: week, day, pillar and content type for every idea. Titles come next. */
export function planSkeleton(opts: { weeks: number; ideasPerWeek: number; pillars: Pillar[]; types: ContentType[] }) {
  const total = opts.weeks * opts.ideasPerWeek;
  const order = interleave(pillarQuotas(opts.pillars, total));
  const types = opts.types.filter((t) => !NEEDS_REAL_DETAILS.has(t.key));
  const typeList = types.length ? types : opts.types;
  const days = spreadDays(opts.ideasPerWeek);
  return order.map((pillar, i) => ({
    week: Math.floor(i / opts.ideasPerWeek),
    day: days[i % opts.ideasPerWeek],
    pillar,
    // Offset by week so the same weekday doesn't always get the same format.
    contentType: typeList[(i + Math.floor(i / opts.ideasPerWeek)) % typeList.length].key,
  }));
}

/** Honest starting ideas without the AI key: built only from the pillar and type descriptions. */
function demoIdea(pillar: Pillar | undefined, type: ContentType | undefined, n: number) {
  const topics = (pillar?.about ?? "").replace(/\.$/, "").split(/,\s*|\s+and\s+/).map((t) => t.trim()).filter(Boolean);
  const topic = topics.length ? topics[n % topics.length] : (pillar?.label ?? "Being a woman today");
  return {
    title: `${type?.label ?? "Post"} on ${topic.charAt(0).toLowerCase()}${topic.slice(1)}`,
    angle: `${pillar?.label ?? "Evergreen"}. ${type ? `Made for ${type.best.toLowerCase()}.` : ""} Replace with your own angle before approving.`.trim(),
  };
}

const IdeaSchema = z.object({
  ideas: z.array(z.object({ n: z.number().int(), title: z.string(), angle: z.string() })),
});

/** Plan a bank's ideas: AI-written titles and angles with the key, honest placeholders without. */
export async function planIdeas(db: Db, opts: { weeks: number; ideasPerWeek: number; focus?: string | null }): Promise<{ ideas: PlannedIdea[]; isDemo: boolean }> {
  const ava = await getAvaConfig(db);
  const skeleton = planSkeleton({ ...opts, pillars: ava.pillars, types: ava.types });
  const pillarOf = (k: string) => ava.pillars.find((p) => p.key === k);
  const typeOf = (k: string) => ava.types.find((t) => t.key === k);

  if (!aiEnabled()) {
    return { isDemo: true, ideas: skeleton.map((s, i) => ({ ...s, ...demoIdea(pillarOf(s.pillar), typeOf(s.contentType), i) })) };
  }

  const recent = await db.select({ hook: posts.hook }).from(posts).where(isNotNull(posts.hook)).orderBy(desc(posts.createdAt)).limit(80);
  const slots = skeleton.map((s, i) => `${i + 1}. Week ${s.week + 1} · ${pillarOf(s.pillar)?.label ?? s.pillar} · ${typeOf(s.contentType)?.label ?? s.contentType}`).join("\n");
  const res = await structured({
    schema: IdeaSchema,
    system: await brandBrief(db),
    task: `${await avaGuidance(db)}

As Ava, plan an evergreen content bank for Simply Being Female: posts that stay true and useful whenever they go out, so they can be written weeks ahead. For every numbered slot below, write one idea that fits its pillar and content type: a short working title (under 70 characters) and a one or two sentence angle saying exactly what the post says or teaches. Make every idea distinct, specific and save-worthy or share-worthy; vary the topics inside each pillar across the weeks. Don't tie ideas to news, dates, prices or named people, and never invent statistics. Return every slot number exactly once.`,
    input: `Pillars:\n${ava.pillars.map((p) => `- ${p.label}: ${p.about}`).join("\n")}\n\n${opts.focus?.trim() ? `The owner wants these woven in where they fit: ${opts.focus.trim()}\n\n` : ""}Already posted or drafted recently (don't repeat):\n${recent.map((r) => `- ${r.hook}`).join("\n") || "- nothing yet"}\n\nSlots:\n${slots}`,
    effort: "medium",
    maxTokens: 16000,
  });
  const byN = new Map(res.ideas.map((x) => [x.n, x]));
  return {
    isDemo: false,
    ideas: skeleton.map((s, i) => {
      const x = byN.get(i + 1);
      const fallback = demoIdea(pillarOf(s.pillar), typeOf(s.contentType), i);
      return { ...s, title: x?.title.trim().slice(0, 120) || fallback.title, angle: x?.angle.trim().slice(0, 600) || fallback.angle };
    }),
  };
}

export type BankInput = { name?: string; start: Date; weeks: number; ideasPerWeek: number; sizes: string[]; style?: string; focus?: string | null };

/** Create a bank and its planned ideas. Nothing is drafted or scheduled yet. Returns the bank id. */
export async function createBank(db: Db, actor: Actor, input: BankInput): Promise<string> {
  const weeks = Math.round(input.weeks);
  const perWeek = Math.round(input.ideasPerWeek);
  if (!(weeks >= BANK_LIMITS.minWeeks && weeks <= BANK_LIMITS.maxWeeks)) throw new WorkflowError(`Plan between ${BANK_LIMITS.minWeeks} and ${BANK_LIMITS.maxWeeks} weeks.`);
  if (!(perWeek >= BANK_LIMITS.minPerWeek && perWeek <= BANK_LIMITS.maxPerWeek)) throw new WorkflowError(`Choose between ${BANK_LIMITS.minPerWeek} and ${BANK_LIMITS.maxPerWeek} ideas a week.`);
  const sizes = [...new Set(input.sizes)].filter((k) => sizeByKey(k));
  if (!sizes.length) throw new WorkflowError("Choose at least one platform size.");
  if (sizes.length > BANK_LIMITS.maxSizes) throw new WorkflowError(`Choose up to ${BANK_LIMITS.maxSizes} sizes, so each idea stays quick to review.`);
  if (Number.isNaN(input.start.getTime())) throw new WorkflowError("Choose a start date.");

  const start = mondayOf(input.start);
  const focus = input.focus?.trim().slice(0, 600) || null;
  const { ideas, isDemo } = await planIdeas(db, { weeks, ideasPerWeek: perWeek, focus });
  const name =
    input.name?.trim().slice(0, 80) ||
    `${weeks} weeks from ${start.toLocaleDateString("en-AU", { timeZone: "Australia/Brisbane", day: "numeric", month: "long" })}`;
  const [bank] = await db
    .insert(contentBanks)
    .values({ name, startDate: start, weeks, ideasPerWeek: perWeek, sizes, style: input.style || "auto", focus, isDemo, createdBy: actor.id ?? null })
    .returning();
  if (ideas.length) await db.insert(bankItems).values(ideas.map((i) => ({ bankId: bank.id, ...i })));
  await audit(db, actor, "bank.create", "content_bank", bank.id, `${weeks} weeks × ${perWeek} ideas, ${sizes.length} sizes${isDemo ? " (demo)" : ""}`);
  return bank.id;
}

/** When an idea is planned to go out: its day in its week, never in the past. */
export function plannedStart(bankStart: Date, week: number, day: number, now = new Date()): Date {
  const at = new Date(bankStart.getTime() + (week * 7 + day) * DAY_MS);
  const soonest = new Date(now.getTime() + 30 * 60_000);
  return at < soonest ? soonest : at;
}

/** The prompt a bank idea is drafted from. No colons: the demo drafter reads text after one as the headline. */
export function ideaPrompt(item: { title: string; angle: string }, pillar?: Pillar, type?: ContentType) {
  const clean = (s: string) => s.replace(/:/g, " -").trim();
  return [
    clean(item.title),
    clean(item.angle),
    `For the pillar ${pillar?.label ?? "of your choice"}${pillar?.about ? ` (${clean(pillar.about)})` : ""}${type ? `, as a ${type.label.toLowerCase()}` : ""}.`,
    "Evergreen, for the content bank. Not tied to news or dates; use [placeholders] for real details.",
  ].join("\n\n");
}

/** Draft the next planned ideas (in plan order) as post sets. Each idea is its own try. */
export async function draftBankItems(db: Db, actor: Actor, bankId: string, max: number) {
  const bank = await db.query.contentBanks.findFirst({ where: eq(contentBanks.id, bankId) });
  if (!bank) throw new WorkflowError("Content bank not found.");
  const ava = await getAvaConfig(db);
  const next = await db
    .select()
    .from(bankItems)
    .where(and(eq(bankItems.bankId, bankId), inArray(bankItems.status, ["planned", "failed"])))
    .orderBy(asc(bankItems.week), asc(bankItems.day), asc(bankItems.createdAt))
    .limit(Math.max(1, Math.min(max, 200)));
  let drafted = 0;
  const problems: string[] = [];
  for (const item of next) {
    try {
      const setId = await createPostSet(db, actor, {
        prompt: ideaPrompt(item, ava.pillars.find((p) => p.key === item.pillar), ava.types.find((t) => t.key === item.contentType)),
        sizes: bank.sizes,
        style: bank.style,
        plan: { pillar: item.pillar, contentType: item.contentType, after: plannedStart(bank.startDate, item.week, item.day) },
      });
      await db.update(bankItems).set({ setId, status: "drafted", error: null }).where(eq(bankItems.id, item.id));
      drafted++;
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      await db.update(bankItems).set({ status: "failed", error: m.slice(0, 300) }).where(eq(bankItems.id, item.id));
      problems.push(`${item.title}: ${m}`);
    }
  }
  await audit(db, actor, "bank.draft", "content_bank", bankId, `${drafted} drafted${problems.length ? `, ${problems.length} failed` : ""}`);
  return { drafted, problems, remaining: await countPlanned(db, bankId) };
}

async function countPlanned(db: Db, bankId: string) {
  const rows = await db.select({ id: bankItems.id }).from(bankItems).where(and(eq(bankItems.bankId, bankId), inArray(bankItems.status, ["planned", "failed"])));
  return rows.length;
}

async function draftedSets(db: Db, bankId: string) {
  const rows = await db.select({ setId: bankItems.setId }).from(bankItems).where(and(eq(bankItems.bankId, bankId), eq(bankItems.status, "drafted")));
  return rows.map((r) => r.setId).filter((s): s is string => Boolean(s));
}

/** Send every drafted post in the bank for approval (content and design), in one go. */
export async function sendBankForApproval(db: Db, actor: Actor, bankId: string) {
  let sent = 0;
  const problems: string[] = [];
  for (const setId of await draftedSets(db, bankId)) {
    const ids = (await db.select({ id: posts.id, status: posts.status }).from(posts).where(eq(posts.setId, setId))).filter((p) => ["saved", "revision_requested"].includes(p.status)).map((p) => p.id);
    if (!ids.length) continue;
    const r = await sendSetForApproval(db, actor, setId, ids);
    sent += r.sent;
    problems.push(...r.problems);
  }
  await audit(db, actor, "bank.send_for_approval", "content_bank", bankId, `${sent} sent`);
  return { sent, problems };
}

/** Schedule every approved post in the bank at its planned slot (or the next best one). */
export async function scheduleBank(db: Db, actor: Actor, bankId: string) {
  let scheduled = 0;
  let waiting = 0;
  for (const setId of await draftedSets(db, bankId)) {
    const r = await scheduleSetAtBestTimes(db, actor, setId);
    scheduled += r.scheduled;
    waiting += r.waiting;
  }
  await audit(db, actor, "bank.schedule", "content_bank", bankId, `${scheduled} scheduled`);
  return { scheduled, waiting };
}

/** Skip an idea (or bring a skipped one back). Drafted ideas are managed from their post set. */
export async function setItemSkipped(db: Db, actor: Actor, itemId: string, skip: boolean) {
  const item = await db.query.bankItems.findFirst({ where: eq(bankItems.id, itemId) });
  if (!item) throw new WorkflowError("Idea not found.");
  if (item.status === "drafted") throw new WorkflowError("This idea is already drafted. Change or deny it from its post set.");
  await db.update(bankItems).set({ status: skip ? "skipped" : "planned" }).where(eq(bankItems.id, itemId));
  await audit(db, actor, skip ? "bank.skip" : "bank.unskip", "bank_item", itemId);
}

/** Edit an idea before it's drafted. */
export async function updateItemIdea(db: Db, actor: Actor, itemId: string, title: string, angle: string) {
  const item = await db.query.bankItems.findFirst({ where: eq(bankItems.id, itemId) });
  if (!item) throw new WorkflowError("Idea not found.");
  if (item.status === "drafted") throw new WorkflowError("This idea is already drafted. Edit the posts in its set instead.");
  const t = title.trim().slice(0, 120);
  if (!t) throw new WorkflowError("Give the idea a title.");
  await db.update(bankItems).set({ title: t, angle: angle.trim().slice(0, 600) || item.angle }).where(eq(bankItems.id, itemId));
  await audit(db, actor, "bank.edit_idea", "bank_item", itemId);
}

/**
 * Delete a plan. Posts drafted from it stay as ordinary post sets, unless `withUnsentDrafts`:
 * then drafts never sent for approval go too. Anything sent, approved, scheduled or live always stays.
 */
export async function deleteBank(db: Db, actor: Actor, bankId: string, opts: { withUnsentDrafts?: boolean } = {}) {
  let removed = 0;
  if (opts.withUnsentDrafts) {
    const sets = (await db.select({ setId: bankItems.setId }).from(bankItems).where(eq(bankItems.bankId, bankId))).map((r) => r.setId).filter((s): s is string => Boolean(s));
    if (sets.length) removed = (await db.delete(posts).where(and(inArray(posts.setId, sets), eq(posts.status, "saved"))).returning({ id: posts.id })).length;
  }
  await db.delete(contentBanks).where(eq(contentBanks.id, bankId));
  await audit(db, actor, "bank.delete", "content_bank", bankId, removed ? `${removed} unsent drafts removed` : undefined);
  return { removed };
}

export type BankStage = "planned" | "drafted" | "awaiting" | "changes" | "approved" | "scheduled" | "published" | "skipped" | "failed";

/** Where each idea is up to: from the plan through approval to published. */
export function itemStage(itemStatus: string, postStatuses: string[]): BankStage {
  if (itemStatus === "skipped" || itemStatus === "failed" || itemStatus === "planned") return itemStatus as BankStage;
  if (!postStatuses.length) return "drafted";
  const live = postStatuses.filter((s) => !["denied", "archived"].includes(s));
  if (!live.length) return "changes";
  if (live.every((s) => s === "published")) return "published";
  const out = ["scheduled", "publishing", "published", "manual_required", "failed"];
  if (live.every((s) => out.includes(s))) return "scheduled";
  if (live.some((s) => s === "revision_requested")) return "changes";
  if (live.every((s) => s === "approved_for_publishing" || out.includes(s))) return "approved";
  if (live.some((s) => ["awaiting_content", "content_approved", "awaiting_design", "design_approved"].includes(s))) return "awaiting";
  return "drafted";
}

/** A bank with every idea, its stage and its posts' planned times. */
export async function bankDetail(db: Db, bankId: string) {
  const bank = await db.query.contentBanks.findFirst({ where: eq(contentBanks.id, bankId) });
  if (!bank) return null;
  const items = await db.select().from(bankItems).where(eq(bankItems.bankId, bankId)).orderBy(asc(bankItems.week), asc(bankItems.day), asc(bankItems.createdAt));
  const setIds = items.map((i) => i.setId).filter((s): s is string => Boolean(s));
  const setPosts = setIds.length
    ? await db.select({ id: posts.id, setId: posts.setId, platform: posts.platform, status: posts.status, scheduledAt: posts.scheduledAt }).from(posts).where(inArray(posts.setId, setIds))
    : [];
  const bySet = new Map<string, typeof setPosts>();
  for (const p of setPosts) if (p.setId) bySet.set(p.setId, [...(bySet.get(p.setId) ?? []), p]);
  const rows = items.map((i) => {
    const ps = i.setId ? (bySet.get(i.setId) ?? []) : [];
    const times = ps.map((p) => p.scheduledAt).filter((d): d is Date => Boolean(d)).sort((a, b) => a.getTime() - b.getTime());
    return { ...i, posts: ps, stage: itemStage(i.status, ps.map((p) => p.status)), firstAt: times[0] ?? null };
  });
  const count = (s: BankStage) => rows.filter((r) => r.stage === s).length;
  return {
    bank,
    rows,
    totals: {
      ideas: rows.filter((r) => r.stage !== "skipped").length,
      posts: setPosts.length,
      planned: count("planned") + count("failed"),
      drafted: count("drafted"),
      awaiting: count("awaiting"),
      changes: count("changes"),
      approved: count("approved"),
      scheduled: count("scheduled") + count("published"),
    },
  };
}

/** Every bank, newest first, with a short progress line. */
export async function listBanks(db: Db) {
  const banks = await db.select().from(contentBanks).orderBy(desc(contentBanks.createdAt));
  if (!banks.length) return [];
  const items = await db.select({ bankId: bankItems.bankId, status: bankItems.status }).from(bankItems).where(inArray(bankItems.bankId, banks.map((b) => b.id)));
  return banks.map((b) => {
    const mine = items.filter((i) => i.bankId === b.id);
    return { ...b, ideas: mine.filter((i) => i.status !== "skipped").length, drafted: mine.filter((i) => i.status === "drafted").length };
  });
}
