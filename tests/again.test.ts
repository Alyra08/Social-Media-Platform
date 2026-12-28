import { describe, expect, it } from "vitest";
import { interactions, posts } from "@/db/schema";
import { nextStep, type Test, testState, WAYS } from "@/lib/again";
import { LINE_GROUPS } from "@/lib/first-lines";
import { fridayWrapUp } from "@/lib/friday";
import { checkLine } from "@/lib/reels";
import { dropTest, getTests, saveResult, startTest } from "@/lib/tests-kept";
import { testDb } from "./helpers";

const at = new Date("2027-01-04T00:00:00Z");
const hours = (h: number) => new Date(at.getTime() + h * 3600_000);
const t = (id: string, result?: Test["result"], post = "p"): Test => ({ id, post, way: "living", line: id, postedAt: at.toISOString(), result });

describe("say it again", () => {
  it("waits three days, then asks for the numbers", () => {
    expect(testState(t("a"), [], hours(1))).toEqual({ state: "waiting", hours: 71 });
    expect(testState(t("a"), [], hours(71.5))).toEqual({ state: "waiting", hours: 1 });
    expect(testState(t("a"), [], hours(72))).toEqual({ state: "ready" });
  });

  it("names a best opening only when it beat another for the same post", () => {
    const a = t("a", { reach: 1000, shares: 8, saves: 4 });
    const b = t("b", { reach: 1000, shares: 3, saves: 2 });
    const small = t("c", { reach: 20, shares: 5, saves: 5 });
    const other = t("d", { reach: 1000, shares: 90, saves: 0 }, "another post");
    const all = [a, b, small, other];
    expect(testState(a, all, at)).toEqual({ state: "read", kept: 12, best: true });
    expect(testState(b, all, at)).toMatchObject({ best: false });
    expect(testState(small, all, at)).toEqual({ state: "small" });
    expect(testState(other, all, at)).toMatchObject({ best: false });
    const zero = [t("x", { reach: 500, shares: 0, saves: 0 }), t("y", { reach: 500, shares: 0, saves: 0 })];
    expect(testState(zero[0], zero, at)).toMatchObject({ best: false });
  });

  it("keeps, scores and removes a try, and refuses what isn't finished", async () => {
    const { db } = await testDb();
    await expect(startTest(db, { post: "One", way: "living", line: "You [do this]." })).rejects.toThrow("brackets");
    await expect(startTest(db, { post: "One", way: "nobody", line: "You wait." })).rejects.toThrow("which woman");
    const [one] = await startTest(db, { post: "One", way: "living", line: "You wait in the car." });
    await expect(saveResult(db, one.id, { reach: 0, shares: 1, saves: 1 })).rejects.toThrow("Whole numbers");
    await expect(saveResult(db, one.id, { reach: 1.5, shares: 1, saves: 1 })).rejects.toThrow("Whole numbers");
    await saveResult(db, one.id, { reach: 400, shares: 2, saves: 2 });
    expect((await getTests(db))[0].result).toEqual({ reach: 400, shares: 2, saves: 2 });
    expect(await dropTest(db, one.id)).toEqual([]);
  });

  it("speaks plainly at every step", () => {
    for (const s of [{ state: "waiting", hours: 60 }, { state: "waiting", hours: 3 }, { state: "ready" }, { state: "small" }, { state: "read", kept: 3, best: true }, { state: "read", kept: 3, best: false }] as const) expect(nextStep(s)).not.toMatch(/!|—/);
  });
});

describe("the bank of first lines", () => {
  it("has forty different lines that never push, blame or warm up", () => {
    const all = LINE_GROUPS.flatMap((g) => g.lines);
    expect(new Set(all).size).toBe(40);
    for (const l of [...all, ...WAYS.map((w) => w.example)]) {
      const [kind, start] = checkLine(l).notes;
      expect(kind.ok && start.ok, l).toBe(true);
    }
  });
});

describe("the Friday wrap-up", () => {
  it("counts only real posts and messages from this week", async () => {
    const { db } = await testDb();
    expect(await fridayWrapUp(db, at)).toEqual(["Nothing went out this week, and that's allowed.", "Next week is open.", "Close the laptop."]);
    const p = { platform: "instagram", format: "post", category: "confidence", hook: "h", caption: "c", callToAction: "a" };
    await db.insert(posts).values([
      { ...p, status: "published", publishedAt: hours(-24) },
      { ...p, status: "published", publishedAt: hours(-24 * 9) },
      { ...p, status: "published", publishedAt: hours(-24), isDemo: true },
      { ...p, status: "saved", scheduledAt: hours(30) },
      { ...p, status: "saved", scheduledAt: hours(31) },
    ] as (typeof posts.$inferInsert)[]);
    const i = { platform: "instagram", kind: "comment", author: "a", text: "t" };
    await db.insert(interactions).values([{ ...i, status: "replied", repliedAt: hours(-5) }, { ...i, status: "new" }, { ...i, status: "new", isSandbox: true }]);
    expect(await fridayWrapUp(db, at)).toEqual(["1 post went out this week.", "You answered 1 message.", "1 message can wait until Tuesday, unless one of them is hurting.", "1 day next week already has something planned.", "Close the laptop."]);
  });
});
