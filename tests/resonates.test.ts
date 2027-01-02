import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { findChecks } from "@/lib/findable";
import { CONTINENTS, MAKE, postCount, WORKS } from "@/lib/resonates-study";
import { learnedGuidance } from "@/lib/learning";
import { type Entry, groups, keptPer1000, leader, resonatesGuidance } from "@/lib/resonates";
import { dropEntry, getEntries, saveEntry } from "@/lib/resonates-store";
import { testDb } from "./helpers";

const e = (subject: string, shares: number, over: Partial<Entry> = {}): Entry => ({ id: crypto.randomUUID(), mine: true, title: "t", link: "", subject, shape: "face", note: "", date: "2027-01-02", numbers: { reach: 1000, shares, saves: 0 }, ...over });

describe("what resonates", () => {
  it("only scores a post when every number is there and enough women saw it", () => {
    expect(keptPer1000(e("load", 12))).toBe(12);
    expect(keptPer1000(e("load", 0, { numbers: { reach: 1000, shares: 4 } }))).toBeNull();
    expect(keptPer1000(e("load", 0, { numbers: { reach: 50, shares: 4, saves: 4 } }))).toBeNull();
  });

  it("waits for three posts in two groups, and ignores other women's posts", () => {
    const load = [e("load", 20), e("load", 22), e("load", 900)];
    expect(leader(groups(load, "subject"))).toBeNull();
    const all = [...load, e("mum", 5), e("mum", 6)];
    expect(leader(groups(all, "subject"))).toBeNull();
    expect(resonatesGuidance(all)).toBe("");
    const ready = [...all, e("mum", 7), e("body", 999, { mine: false })];
    expect(leader(groups(ready, "subject"))).toMatchObject({ id: "load", kept: 22, posts: 3 });
    expect(groups(ready, "subject").map((g) => g.id)).toEqual(["load", "mum"]);
    expect(resonatesGuidance(ready)).toContain("The mental load");
  });

  it("keeps empty boxes empty, refuses what doesn't make sense, and reaches Ava", async () => {
    const { db } = await testDb();
    const now = new Date("2027-01-02T00:00:00Z");
    const ok = { mine: true, title: "One", subject: "load", shape: "face" };
    await expect(saveEntry(db, { ...ok, title: " " }, now)).rejects.toThrow("first line");
    await expect(saveEntry(db, { ...ok, link: "javascript:alert(1)" }, now)).rejects.toThrow("link");
    await expect(saveEntry(db, { ...ok, subject: "x" }, now)).rejects.toThrow("about");
    await expect(saveEntry(db, { ...ok, date: "2027-02-01" }, now)).rejects.toThrow("day");
    await expect(saveEntry(db, { ...ok, numbers: { likes: "1.5" } }, now)).rejects.toThrow("whole number");
    const [one] = await saveEntry(db, { ...ok, numbers: { reach: "400", likes: "0", saves: "" } }, now);
    expect(one.numbers).toEqual({ reach: 400, likes: 0 });
    expect(one.date).toBe("2027-01-02");
    expect(await dropEntry(db, one.id)).toEqual([]);
    for (const [subject, shares] of [["load", 20], ["load", 20], ["load", 20], ["mum", 5], ["mum", 5], ["mum", 5]] as const) await saveEntry(db, { ...ok, subject, numbers: { reach: 1000, shares, saves: 0 } }, now);
    expect(await getEntries(db)).toHaveLength(6);
    expect(await learnedGuidance(db, ["voice"])).toContain("The mental load");
    expect(await learnedGuidance(db, ["editorial"])).toBe("");
  });
});

describe("the January study", () => {
  it("has ten accounts on six continents, most watched first, and evidence behind every claim", () => {
    expect(CONTINENTS).toHaveLength(6);
    const urls = new Set<string>();
    for (const c of CONTINENTS) {
      expect(c.accounts, c.name).toHaveLength(10);
      for (const a of c.accounts) {
        expect(a.posts.length, a.name).toBeGreaterThan(0);
        expect(a.followers, a.name).toBeGreaterThan(0);
        a.posts.forEach((p, i) => {
          expect(p.url).toMatch(/^https:\/\/www\.youtube\.com\/(watch\?v=|shorts\/)[\w-]+$/);
          expect(p.views).toBeLessThanOrEqual(a.posts[i - 1]?.views ?? Infinity);
          urls.add(p.url);
        });
      }
    }
    expect(urls.size).toBe(postCount);
    for (const w of WORKS) expect(w.seen.length, w.name).toBeGreaterThan(1);
  });

  it("keeps SBF's versions in SBF's voice and findable, with no one else's name in them", () => {
    expect(MAKE).toHaveLength(12);
    const names = CONTINENTS.flatMap((c) => c.accounts.map((a) => a.name));
    for (const m of MAKE) {
      const all = [m.label, m.hook, m.make, m.search, m.why].join("\n");
      expect(checkBrandCopy({ hook: m.hook, caption: `${m.label}. ${m.search}`, supportingCopy: `${m.make} ${m.why}` }).filter((i) => !["headline-full-stop", "unfinished"].includes(i.rule)), m.hook).toEqual([]);
      expect(findChecks({ onScreen: `${m.label}. ${m.hook}`, hook: m.hook, caption: m.search }).filter((c) => !c.ok), m.hook).toEqual([]);
      for (const n of names) expect(all).not.toContain(n);
    }
  });
});
