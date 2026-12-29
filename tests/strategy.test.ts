import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { eventRsvps, events, postMetrics, posts, subscribers } from "@/db/schema";
import { reviewCopy } from "@/lib/brand/review";
import { getStrategy, giveStrategyToAva, saveMoney, setKindDone, setTaskDone, strategyMeasures } from "@/lib/strategy";
import { ADMIRED, AVA_MARK_START, AVA_STRATEGY, cleanMoney, currentPhase, DECISIONS, DEFAULT_MONEY, KIND_LIMITS, KINDNESS, LATER, LEAD_IN, LISTEN_RULES, lowestPoint, MONEY_RULES, moneyResults, MONTH_LOOP, MONTH_REVIEW, SAVED_MAP, PHASES, PROFIT_PATH, profitableFrom, RHYTHM, SAVED_LESSONS, TASK_IDS, TRENDS, weekKey, withAvaStrategy, YEAR_THREAD } from "@/lib/strategy-plan";
import { getSetting, setSetting } from "@/lib/system";
import { testDb } from "./helpers";

describe("the plan", () => {
  it("picks the month in Brisbane time, before, during and after the year", () => {
    expect(currentPhase(new Date("2026-12-26T00:00:00Z"))).toBe(LEAD_IN);
    expect(currentPhase(new Date("2026-12-31T15:00:00Z")).month).toBe("January"); // already 1 Jan in Brisbane
    expect(currentPhase(new Date("2027-01-31T15:00:00Z")).month).toBe("February"); // already 1 Feb in Brisbane
    expect(currentPhase(new Date("2028-02-01T00:00:00Z")).month).toBe("December");
  });

  it("has a unique id for every step", () => {
    expect(TASK_IDS.size).toBe([LEAD_IN, ...PHASES].flatMap((p) => p.tasks).length);
  });

  it("gives all twelve months a question, and keeps paid offers out of them", () => {
    expect(PHASES.map((p) => p.key)).toEqual(Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`));
    for (const p of [LEAD_IN, ...PHASES]) {
      expect(p.question.endsWith("?")).toBe(true);
      expect(p.themes.length).toBeGreaterThan(0);
      // The content bank link carries all of this in a 600-character field.
      expect(`${p.title}: ${p.aim} Question: ${p.question} Subjects: ${p.themes.join("; ")}.`.length).toBeLessThanOrEqual(600);
    }
    expect(JSON.stringify(PHASES)).not.toMatch(/coaching|membership|retreat|partner you|sponsor/i);
  });

  it("keeps to the brand's punctuation", () => {
    const words = JSON.stringify([LEAD_IN, YEAR_THREAD, PHASES, RHYTHM, SAVED_LESSONS, MONEY_RULES, DECISIONS, KINDNESS, KIND_LIMITS, ADMIRED, MONTH_LOOP, MONTH_REVIEW, SAVED_MAP, LISTEN_RULES, LATER, PROFIT_PATH, TRENDS]);
    expect(words).not.toMatch(/swift|taylor/i); // the brand brief rules out naming celebrities
    expect(words).not.toMatch(/!|\p{Extended_Pictographic}/u);
    expect(reviewCopy(AVA_STRATEGY).score).toBeGreaterThan(0);
  });
});

describe("the money plan", () => {
  it("adds up each month and the running total", () => {
    const rows = moneyResults(DEFAULT_MONEY);
    expect(rows[0]).toMatchObject({ income: 0, costs: 300, result: -1800, total: -2800 });
    expect(rows[1]).toMatchObject({ income: 750, costs: 416, result: -1166 });
    expect(rows[5].total).toBe(rows.reduce((a, r) => a + r.result, -DEFAULT_MONEY.setup));
    expect(profitableFrom(rows)).toBe("Month 5");
  });

  it("finds the most money needed along the way, not just the end total", () => {
    expect(lowestPoint(moneyResults(DEFAULT_MONEY), DEFAULT_MONEY.setup)).toEqual({ short: 4754, month: "Month 4" });
    const rich = { ...DEFAULT_MONEY, ownPay: 0, running: 0 };
    expect(lowestPoint(moneyResults(rich), rich.setup)).toEqual({ short: 1000, month: null });
  });

  it("only calls it profitable when every later month pays its way too", () => {
    const r = (month: string, result: number) => ({ month, result, income: 0, costs: 0, ownPay: 0, total: 0 });
    expect(profitableFrom([r("January", 5), r("February", -1), r("March", 2)])).toBe("March");
    expect(profitableFrom([r("January", 5), r("February", -1)])).toBeNull();
  });

  it("turns bad input into a safe, complete plan", () => {
    const p = cleanMoney({ price: { circle: "-5", coaching: "abc" }, volume: { circle: [1.6, null, 9e9] }, ownPay: Infinity });
    expect(p.price.circle).toBe(0);
    expect(p.price.coaching).toBe(0);
    expect(p.price.online).toBe(DEFAULT_MONEY.price.online);
    expect(p.volume.circle).toEqual([2, 0, 100_000, 0, 0, 0]);
    expect(p.ownPay).toBe(0);
    expect(cleanMoney(undefined)).toEqual(DEFAULT_MONEY);
  });
});

describe("saving", () => {
  it("keeps ticked steps and money separate, and refuses unknown steps", async () => {
    const { db } = await testDb();
    expect(await getStrategy(db)).toMatchObject({ done: [], isExample: true });
    await setTaskDone(db, "jan-story", true);
    await saveMoney(db, { ...DEFAULT_MONEY, ownPay: 900 });
    await setTaskDone(db, "feb-ask", true);
    await setTaskDone(db, "jan-story", false);
    const s = await getStrategy(db);
    expect(s.done).toEqual(["feb-ask"]);
    expect(s.money.ownPay).toBe(900);
    expect(s.isExample).toBe(false);
    await expect(setTaskDone(db, "nope", true)).rejects.toThrow();
  });

  it("starts the weekly kindnesses fresh each Monday in Brisbane, and leaves the rest alone", async () => {
    const { db } = await testDb();
    const sunday = new Date("2027-01-10T13:00:00Z"); // 11 pm Sunday
    const monday = new Date("2027-01-10T14:30:00Z"); // half past midnight, Monday
    expect([weekKey(sunday), weekKey(monday)]).toEqual(["2027-01-04", "2027-01-11"]);
    await setTaskDone(db, "jan-story", true);
    await setKindDone(db, "answer", true, sunday);
    await setKindDone(db, "answer", true, sunday);
    await setKindDone(db, "thank", true, sunday);
    await setKindDone(db, "thank", false, sunday);
    expect((await getStrategy(db, sunday)).kind).toEqual(["answer"]);
    expect(await getStrategy(db, monday)).toMatchObject({ kind: [], done: ["jan-story"] });
    await expect(setKindDone(db, "nope", true)).rejects.toThrow();
  });

  it("gives Ava the strategy once and keeps the owner's own instructions", async () => {
    const { db } = await testDb();
    await setSetting(db, "avaInstructions", "Always mention the dog.");
    await giveStrategyToAva(db);
    await giveStrategyToAva(db);
    const text = await getSetting(db, "avaInstructions");
    expect(text.startsWith("Always mention the dog.")).toBe(true);
    expect(text.split(AVA_MARK_START)).toHaveLength(2);
    expect(withAvaStrategy("")).toBe(AVA_STRATEGY);
    // An earlier version is replaced, not kept beside the new one.
    expect(withAvaStrategy("Mine.\n\n[Strategy, January to June 2027]\nold\n[End of strategy]")).toBe(`Mine.\n\n${AVA_STRATEGY}`);
    await setSetting(db, "avaInstructions", "x".repeat(3900));
    await expect(giveStrategyToAva(db)).rejects.toThrow(/nearly full/);
    expect(await getSetting(db, "avaInstructions")).toBe("x".repeat(3900));
  });
});

describe("live measures", () => {
  it("counts real activity only, and each post's newest reading once", async () => {
    const { db } = await testDb();
    const now = new Date("2027-03-01T00:00:00Z");
    expect(await strategyMeasures(db, now)).toMatchObject({ readers: 0, cameBack: 0, sharesPer1000: null });

    await db.insert(subscribers).values([
      { email: "a@test.local", token: "1", status: "confirmed" },
      { email: "b@test.local", token: "2", status: "pending" },
    ]);
    const ev = await db
      .insert(events)
      .values(["2027-01-10", "2027-02-10", "2027-04-10"].map((d, i) => ({ slug: `e${i}`, title: "Circle", startsAt: new Date(d), status: "published" })))
      .returning();
    await db.insert(eventRsvps).values([
      { eventId: ev[0].id, name: "A", email: "a@test.local", token: "r1" },
      { eventId: ev[1].id, name: "A", email: "A@test.local", token: "r2" },
      { eventId: ev[0].id, name: "B", email: "b@test.local", token: "r3" },
      { eventId: ev[2].id, name: "B", email: "b@test.local", token: "r4" }, // still to come
    ]);
    const base = { platform: "instagram", format: "carousel", category: "confidence", hook: "h", caption: "c", callToAction: "x", status: "published", publishedAt: new Date("2027-02-20") };
    const [real, demo] = await db.insert(posts).values([base, { ...base, isDemo: true }]).returning();
    await db.insert(postMetrics).values([
      { postId: real.id, platform: "instagram", reach: 500, shares: 1, saves: 1, capturedAt: new Date("2027-02-21") },
      { postId: real.id, platform: "instagram", reach: 1000, shares: 12, saves: 30, capturedAt: new Date("2027-02-25") },
      { postId: real.id, platform: "instagram", reach: 9000, shares: 900, isSandbox: true, capturedAt: new Date("2027-02-26") },
      { postId: demo.id, platform: "instagram", reach: 9000, shares: 900, capturedAt: new Date("2027-02-26") },
    ]);
    expect(await strategyMeasures(db, now)).toMatchObject({ readers: 1, attended: 2, cameBack: 1, published: 1, sharesPer1000: 12, savesPer1000: 30 });
  });
});

describe("the Strategy page's views", () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) ? [join(dir, f.name)] : []));
  it("has a real section behind every link into it", () => {
    const dir = "src/app/(app)/strategy";
    const page = files(dir).map((f) => readFileSync(f, "utf8")).join("\n");
    const ids = new Set([...page.matchAll(/\bid="([a-z-]+)"/g)].map((m) => m[1]));
    const linked = files("src").flatMap((f) => [...readFileSync(f, "utf8").matchAll(/\/strategy#([a-z-]+)/g)].map((m) => m[1]));
    const listed = [...readFileSync(join(dir, "page.tsx"), "utf8").matchAll(/sections: (\[\[.*\]\])/g)].flatMap((m) => (JSON.parse(m[1]) as string[][]).map((s) => s[0]));
    expect(listed.length).toBeGreaterThan(10);
    expect([...linked, ...listed].filter((id) => !ids.has(id))).toEqual([]);
  });
});
