import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { FILM_DAY, FORMATS, isNewYearWeek, NEW_YEAR_STORIES, STORY_QUESTIONS } from "@/lib/formats";
import { listen, ROUTINE, THEMES, TOGETHER, WHERE_SHE_IS } from "@/lib/listening";
import { SEARCH_WORDS, WORD_PLACES } from "@/lib/profile-checks";
import { byTopic } from "@/lib/reels";
import { MONTH_REVIEW, SAVED_MAP } from "@/lib/strategy-plan";
import { WELCOME_LETTERS } from "@/lib/welcome-letters";

describe("ideas kept from the owner's saved posts", () => {
  it("follows the brand in every line she might copy", () => {
    const all = JSON.stringify([FORMATS, FILM_DAY, STORY_QUESTIONS, NEW_YEAR_STORIES, THEMES, ROUTINE, WHERE_SHE_IS, TOGETHER, SEARCH_WORDS, WORD_PLACES, MONTH_REVIEW, WELCOME_LETTERS]);
    expect(all).not.toMatch(/!|—|\p{Extended_Pictographic}/u);
    expect(checkBrandCopy({ caption: all.replaceAll("ADHD", "") }).map((i) => i.detail)).toEqual([]);
  });

  it("adds up to the time it promises", () => {
    expect(FILM_DAY.reduce((a, f) => a + f.minutes, 0)).toBe(240);
    expect(ROUTINE.reduce((a, r) => a + r.minutes, 0)).toBe(15);
    expect(FORMATS).toHaveLength(10);
    expect(STORY_QUESTIONS).toHaveLength(10);
  });

  it("accounts for all 28 images, and every link reaches a real page and section", () => {
    expect(SAVED_MAP.reduce((a, m) => a + m.images, 0)).toBe(28);
    for (const { href } of [...SAVED_MAP.flatMap((m) => m.kept), ...MONTH_REVIEW, ...THEMES]) {
      const [path, id] = href.split("#");
      const dir = join("src/app/(app)", path);
      expect(existsSync(join(dir, "page.tsx")), href).toBe(true);
      if (id) {
        const code = readdirSync(dir).filter((f) => f.endsWith(".tsx")).map((f) => readFileSync(join(dir, f), "utf8")).join();
        expect(code.includes(`id="${id}"`), href).toBe(true);
      }
    }
  });

  it("shows the New Year's Eve Stories only in the last days of December, Brisbane time", () => {
    expect(isNewYearWeek(new Date("2026-12-28T00:00:00Z"))).toBe(true);
    expect(isNewYearWeek(new Date("2026-12-25T14:30:00Z"))).toBe(true);
    expect(isNewYearWeek(new Date("2026-12-31T14:30:00Z"))).toBe(false);
  });
});

describe("what women keep saying", () => {
  it("groups comments by subject, separates wishes, and keeps her words", () => {
    const r = listen("I'm so lonely since we moved here\nI wish I didn't feel alone at night\nI'm exhausted and I do it all\nNice post\nWhat colour is that wall?");
    expect(r.read).toBe(4);
    expect(r.heard[0]).toMatchObject({ count: 2, worries: ["I'm so lonely since we moved here"], wishes: ["I wish I didn't feel alone at night"] });
    expect(r.heard[1].theme.id).toBe("load");
    expect(r.other).toBe(1);
  });

  it("never quotes a woman who may not be safe", () => {
    const r = listen("My husband hits me and I feel so alone\nI don't want to be here anymore, I'm so tired");
    expect(r.careful).toBe(2);
    expect(r.heard).toEqual([]);
  });

  it("copes with nothing", () => expect(listen("  \n")).toEqual({ read: 0, heard: [], other: 0, careful: 0 }));
});

describe("results by subject", () => {
  const p = (category: string, saves: number, reach = 1000) => ({ category, reach, shares: 0, saves });
  it("waits until two subjects can be compared fairly", () => {
    expect(byTopic([p("a", 5), p("a", 5), p("b", 90)])).toBeNull();
    expect(byTopic([p("a", 5), p("a", 15), p("b", 30), p("b", 50), p("b", 9, 0)])).toEqual([
      { topic: "b", posts: 2, reach: 2000, sent: 40 },
      { topic: "a", posts: 2, reach: 2000, sent: 10 },
    ]);
  });
});
