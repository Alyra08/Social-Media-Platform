import { describe, it, expect, beforeEach } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { testDb } from "./helpers";
import type { Db } from "@/db/client";
import { bankItems, designs, posts } from "@/db/schema";
import type { Actor } from "@/lib/system";
import { DEFAULT_CONTENT_TYPES, DEFAULT_PILLARS } from "@/lib/ava-defaults";
import {
  bankDetail,
  createBank,
  deleteBank,
  draftBankItems,
  ideaPrompt,
  interleave,
  itemStage,
  mondayOf,
  pillarQuotas,
  planSkeleton,
  plannedStart,
  scheduleBank,
  sendBankForApproval,
  setItemSkipped,
  spreadDays,
  updateItemIdea,
} from "@/lib/content-bank";
import { decideDesign, decidePost } from "@/lib/workflow";

let db: Db;
let owner: Actor;
beforeEach(async () => {
  ({ db, owner } = await testDb());
});

const DAY = 86400_000;
const inTwoWeeks = () => new Date(mondayOf(new Date()).getTime() + 14 * DAY + 9 * 3600_000);

describe("content bank planning", () => {
  it("shares ideas across pillars by their targets, exactly adding up", () => {
    const q = pillarQuotas(DEFAULT_PILLARS, 40);
    expect([...q.values()].reduce((a, b) => a + b, 0)).toBe(40);
    expect(q.get("now-is-our-time")).toBe(8); // 20%
    expect(q.get("practical-courage")).toBe(6); // 15%
    expect(q.get("good-news")).toBe(2); // 5%
    // No targets at all: equal shares.
    const even = pillarQuotas(DEFAULT_PILLARS.slice(0, 4).map((p) => ({ ...p, target: 0 })), 8);
    expect([...even.values()]).toEqual([2, 2, 2, 2]);
  });

  it("spreads each pillar through the plan instead of bunching it", () => {
    const order = interleave(pillarQuotas(DEFAULT_PILLARS, 40));
    const firstHalf = order.slice(0, 20).filter((k) => k === "now-is-our-time").length;
    expect(firstHalf).toBe(4); // half of 8
    for (let i = 1; i < order.length; i++) expect(order[i] === order[i - 1] && order[i] === order[i + 1]).toBe(false); // never three in a row
  });

  it("spreads ideas across the week and leaves out types that need real details", () => {
    expect(spreadDays(5)).toEqual([0, 1, 2, 4, 5]);
    expect(spreadDays(7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(new Set(spreadDays(14)).size).toBe(7);
    const s = planSkeleton({ weeks: 8, ideasPerWeek: 5, pillars: DEFAULT_PILLARS, types: DEFAULT_CONTENT_TYPES });
    expect(s).toHaveLength(40);
    expect(s.filter((x) => x.week === 7)).toHaveLength(5);
    expect(s.some((x) => x.contentType === "event-invite" || x.contentType === "spotlight")).toBe(false);
    expect(new Set(s.map((x) => x.contentType)).size).toBeGreaterThan(8);
  });

  it("starts weeks on Monday in Brisbane and never plans into the past", () => {
    const m = mondayOf(new Date("2027-01-07T03:00:00Z")); // Thursday 1 pm Brisbane
    expect(m.toISOString()).toBe("2027-01-03T14:00:00.000Z"); // Monday 4 Jan 00:00 Brisbane
    const now = new Date("2027-01-06T00:00:00Z");
    expect(plannedStart(m, 0, 0, now).getTime()).toBe(now.getTime() + 30 * 60_000);
    expect(plannedStart(m, 1, 2, now).toISOString()).toBe("2027-01-12T14:00:00.000Z");
  });

  it("writes draft prompts without colons (the demo drafter splits on them)", () => {
    const p = ideaPrompt({ title: "Ask: what's it worth?", angle: "Three lines to use" }, DEFAULT_PILLARS[0], DEFAULT_CONTENT_TYPES[0]);
    expect(p.includes(":")).toBe(false);
    expect(p).toContain("Now is our time");
  });
});

describe("content bank workflow", () => {
  it("plans every idea without drafting anything, and checks the inputs", async () => {
    const id = await createBank(db, owner, { start: inTwoWeeks(), weeks: 8, ideasPerWeek: 5, sizes: ["instagram:ig_portrait", "facebook:facebook"] });
    const d = (await bankDetail(db, id))!;
    expect(d.bank.isDemo).toBe(true);
    expect(d.bank.startDate.getTime()).toBe(mondayOf(inTwoWeeks()).getTime());
    expect(d.rows).toHaveLength(40);
    expect(d.rows.every((r) => r.stage === "planned" && !r.setId)).toBe(true);
    expect(await db.select().from(posts)).toHaveLength(0);

    await expect(createBank(db, owner, { start: inTwoWeeks(), weeks: 20, ideasPerWeek: 5, sizes: ["instagram:ig_portrait"] })).rejects.toThrow(/weeks/);
    await expect(createBank(db, owner, { start: inTwoWeeks(), weeks: 4, ideasPerWeek: 5, sizes: ["nope:nope"] })).rejects.toThrow(/size/);
  });

  it("drafts ideas in order, each in its own week, without piling onto the same slot", async () => {
    const id = await createBank(db, owner, { start: inTwoWeeks(), weeks: 3, ideasPerWeek: 3, sizes: ["instagram:ig_portrait", "threads:x"] });
    const r = await draftBankItems(db, owner, id, 6);
    expect(r.drafted).toBe(6);
    expect(r.remaining).toBe(3);
    const d = (await bankDetail(db, id))!;
    const start = d.bank.startDate.getTime();
    for (const row of d.rows.filter((x) => x.setId)) {
      expect(row.posts).toHaveLength(2);
      for (const p of row.posts) {
        expect(p.scheduledAt!.getTime()).toBeGreaterThanOrEqual(start + (row.week * 7 + row.day) * DAY);
        expect(p.scheduledAt!.getTime()).toBeLessThan(start + (row.week + 1) * 7 * DAY + 2 * DAY);
      }
    }
    expect(d.rows.filter((x) => x.week === 2).every((x) => x.stage === "planned")).toBe(true);
    // Drafts hold their slots: no two Instagram drafts within three hours, at most two a day.
    const ig = (await db.select().from(posts).where(eq(posts.platform, "instagram"))).map((p) => p.scheduledAt!.getTime()).sort();
    for (let i = 1; i < ig.length; i++) expect(ig[i] - ig[i - 1]).toBeGreaterThanOrEqual(3 * 3600_000);
    const perDay = new Map<string, number>();
    for (const t of ig) {
      const k = new Date(t + 10 * 3600_000).toISOString().slice(0, 10);
      perDay.set(k, (perDay.get(k) ?? 0) + 1);
    }
    expect(Math.max(...perDay.values())).toBeLessThanOrEqual(2);
    // The planned pillar and type are kept on the posts.
    const first = d.rows.find((x) => x.setId)!;
    const fp = await db.select().from(posts).where(eq(posts.setId, first.setId!));
    expect(fp.every((p) => p.pillar === first.pillar && p.contentType === first.contentType)).toBe(true);
  });

  it("goes through the normal approvals, then schedules approved posts in their planned week", async () => {
    const id = await createBank(db, owner, { start: inTwoWeeks(), weeks: 1, ideasPerWeek: 2, sizes: ["instagram:ig_portrait"] });
    await draftBankItems(db, owner, id, 2);
    // Demo drafts need a real caption before they can go for approval.
    expect((await sendBankForApproval(db, owner, id)).sent).toBe(0);
    await db.update(posts).set({ caption: "I rewrote the email four times. Who taught you to ask for less?" });
    expect((await sendBankForApproval(db, owner, id)).sent).toBe(2);
    expect((await bankDetail(db, id))!.totals.awaiting).toBe(2);

    // Nothing schedules before approval.
    expect((await scheduleBank(db, owner, id)).scheduled).toBe(0);

    const before = new Map((await db.select().from(posts)).map((p) => [p.id, p.scheduledAt!.getTime()]));
    for (const p of await db.select().from(posts)) {
      await decidePost(db, owner, p.id, "approve", undefined, { overrideBrandWarnings: true });
      const [dz] = await db.select().from(designs).where(eq(designs.postId, p.id));
      await decideDesign(db, owner, dz.id, "approve");
    }
    expect((await bankDetail(db, id))!.totals.approved).toBe(2);
    const r = await scheduleBank(db, owner, id);
    expect(r.scheduled).toBe(2);
    const after = await db.select().from(posts);
    expect(after.every((p) => p.status === "scheduled" && p.scheduledAt!.getTime() === before.get(p.id))).toBe(true);
    expect((await bankDetail(db, id))!.totals.scheduled).toBe(2);
  });

  it("lets ideas be edited or skipped until they're drafted, and deleting a plan keeps its posts", async () => {
    const id = await createBank(db, owner, { start: inTwoWeeks(), weeks: 1, ideasPerWeek: 3, sizes: ["instagram:ig_portrait"] });
    const items = await db.select().from(bankItems).where(eq(bankItems.bankId, id));
    await updateItemIdea(db, owner, items[0].id, "Three lines for asking for the raise", "Word for word, with the pause.");
    await setItemSkipped(db, owner, items[1].id, true);
    const r = await draftBankItems(db, owner, id, 10);
    expect(r.drafted).toBe(2); // the skipped one is left alone
    const drafted = (await db.select().from(bankItems).where(eq(bankItems.bankId, id))).find((i) => i.id === items[0].id)!;
    expect(drafted.status).toBe("drafted");
    await expect(updateItemIdea(db, owner, drafted.id, "New", "")).rejects.toThrow(/already drafted/);
    await expect(setItemSkipped(db, owner, drafted.id, true)).rejects.toThrow(/already drafted/);
    const setIds = (await db.select().from(bankItems).where(eq(bankItems.bankId, id))).map((i) => i.setId).filter((s): s is string => Boolean(s));
    await deleteBank(db, owner, id);
    expect(await db.select().from(bankItems)).toHaveLength(0);
    expect(await db.select().from(posts).where(inArray(posts.setId, setIds))).toHaveLength(2);
  });

  it("can delete a plan with its unsent drafts, but never posts already sent for approval", async () => {
    const id = await createBank(db, owner, { start: inTwoWeeks(), weeks: 1, ideasPerWeek: 2, sizes: ["instagram:ig_portrait"] });
    await draftBankItems(db, owner, id, 2);
    const [sent] = await db.select().from(posts);
    await db.update(posts).set({ status: "awaiting_content" }).where(eq(posts.id, sent.id));
    const r = await deleteBank(db, owner, id, { withUnsentDrafts: true });
    expect(r.removed).toBe(1);
    const left = await db.select().from(posts);
    expect(left.map((p) => p.id)).toEqual([sent.id]);
    expect(await db.select().from(designs).where(eq(designs.postId, sent.id))).toHaveLength(1);
  });

  it("reports each idea's stage from its posts", () => {
    expect(itemStage("planned", [])).toBe("planned");
    expect(itemStage("drafted", ["saved", "saved"])).toBe("drafted");
    expect(itemStage("drafted", ["awaiting_content", "saved"])).toBe("awaiting");
    expect(itemStage("drafted", ["awaiting_design", "design_approved"])).toBe("awaiting");
    expect(itemStage("drafted", ["revision_requested", "awaiting_content"])).toBe("changes");
    expect(itemStage("drafted", ["approved_for_publishing", "scheduled"])).toBe("approved");
    expect(itemStage("drafted", ["scheduled", "published", "denied"])).toBe("scheduled");
    expect(itemStage("drafted", ["published"])).toBe("published");
  });
});
