import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { FILM_DAY, FORMATS, isNewYearWeek, NEW_YEAR_STORIES, STORY_QUESTIONS } from "@/lib/formats";
import { listen, ROUTINE, THEMES, TOGETHER, WHERE_SHE_IS } from "@/lib/listening";
import { SEARCH_WORDS, WORD_PLACES } from "@/lib/profile-checks";
import { byTopic } from "@/lib/reels";
import { MONTH_REVIEW, PHASES, PREDICTIONS, SAVED_MAP } from "@/lib/strategy-plan";
import { ASK_HER, CIRCLE_LETTERS, CIRCLE_ORDER, HER_YES } from "@/lib/circle-letters";
import { ASK_FIRST, CAROUSEL_CHECK, STUDY, TWO_JOBS } from "@/lib/formats";
import { APP_SETTINGS } from "@/lib/profile-checks";
import { lastSeven, weekPlan } from "@/lib/reels";
import { DICTIONARY, EYE_HABITS, NEVER_WORDS, TASTE } from "@/lib/taste";
import { keepTasteRule, TasteRequest } from "@/lib/taste-test";
import { learnedGuidance } from "@/lib/learning";
import { getStrategy, saveYearPage, setTaskDone } from "@/lib/strategy";
import { cleanYearPage, COULD_GO_WRONG, YEAR_QUESTIONS } from "@/lib/year-page";
import { testDb } from "./helpers";
import { FIRST_PEOPLE, THREAD } from "@/lib/people";
import { MEN, MEN_FACT, MEN_LINE, MEN_POSTS, SAY_IT } from "@/lib/men";
import { CARE, FIRST_THREE, inviteMessage, NAMES, PODCAST, QUESTIONS, SHAPE } from "@/lib/podcast";
import { HUMAN_FACTS, PICTURES, PROMISES, WORD_PROMPTS } from "@/lib/human";
import { ALWAYS, FIRST_FOUR, PARTS, SIGNATURE } from "@/lib/signature";
import { ANSWER, NEVER_PAY, PAY_FOR, READY, RULES, STEPS } from "@/lib/widen-plan";
import { LEAVE_FOR_NOW, plugPlan } from "@/lib/plug-plan";
import { askMessage, FEED_WAYS, PLANNER_REEL } from "@/lib/concepts";
import { WAYS } from "@/lib/again";
import { LINE_GROUPS } from "@/lib/first-lines";
import { PODCAST_NOTE } from "@/lib/outlets";
import { DOUBTS } from "@/lib/circle-letters";
import { SERIES } from "@/lib/formats";
import { dropIdea, getIdeas, IDEA_LENGTH, IDEA_MAX, keepIdea } from "@/lib/ideas";
import { BIO_LIMIT, SENTENCES } from "@/lib/profile-checks";
import { setSetting } from "@/lib/system";
import { BESTIE_CARE, BESTIE_STEPS, BESTIE_YEAR } from "@/lib/bestie-year";
import { COMMENTS, FIRST_MESSAGES } from "@/lib/talking";
import { VALUES } from "@/lib/taste";
import { WELCOME_LETTERS } from "@/lib/welcome-letters";

describe("ideas kept from the owner's saved posts", () => {
  it("follows the brand in every line she might copy", () => {
    const all = JSON.stringify([BESTIE_YEAR, BESTIE_STEPS, BESTIE_CARE, FORMATS, CAROUSEL_CHECK, PREDICTIONS.map((p) => [p.name, p.ours]), FILM_DAY, STORY_QUESTIONS, NEW_YEAR_STORIES, THEMES, ROUTINE, WHERE_SHE_IS, TOGETHER, SEARCH_WORDS, WORD_PLACES, MONTH_REVIEW, WELCOME_LETTERS, ASK_HER, CIRCLE_LETTERS, CIRCLE_ORDER, HER_YES, ASK_FIRST, STUDY, TWO_JOBS, DICTIONARY, EYE_HABITS, TASTE, COULD_GO_WRONG, YEAR_QUESTIONS, SERIES, SENTENCES, VALUES, LINE_GROUPS, WAYS, PODCAST_NOTE, PLANNER_REEL.data.lesson, FIRST_PEOPLE, THREAD, plugPlan(), LEAVE_FOR_NOW, ANSWER, READY, STEPS, PAY_FOR, NEVER_PAY, RULES, SIGNATURE, ALWAYS, FIRST_FOUR, PICTURES, PROMISES, HUMAN_FACTS, WORD_PROMPTS, PARTS.map((p) => [p.name, p.shape, p.ask, p.hook("Ana")]), MEN, MEN_LINE, MEN_POSTS, MEN_FACT, SAY_IT, PODCAST, NAMES, SHAPE, QUESTIONS, CARE, FIRST_THREE, inviteMessage(), FEED_WAYS, askMessage("Sam"), DOUBTS, COMMENTS, FIRST_MESSAGES]);
    expect(all).not.toMatch(/!|—|\p{Extended_Pictographic}/u);
    expect(checkBrandCopy({ caption: all.replaceAll("ADHD", "").replace(/https?:[^"]+/g, "") }).filter((i) => i.rule !== "unfinished").map((i) => i.detail)).toEqual([]);
  });

  it("adds up to the time it promises", () => {
    expect(FILM_DAY.reduce((a, f) => a + f.minutes, 0)).toBe(240);
    expect(ROUTINE.reduce((a, r) => a + r.minutes, 0)).toBe(15);
    expect(CIRCLE_ORDER.reduce((a, r) => a + r.minutes, 0)).toBe(90);
    expect(FORMATS).toHaveLength(11);
    expect(new Set(BESTIE_YEAR.map((b) => b.month)).size).toBe(12);
    expect(COMMENTS).toHaveLength(9);
    expect(SENTENCES.every((s) => s.text.length <= BIO_LIMIT)).toBe(true);
    expect(STORY_QUESTIONS).toHaveLength(10);
  });

  it("accounts for all 118 images, and every link reaches a real page and section", () => {
    expect(SAVED_MAP.reduce((a, m) => a + m.images, 0)).toBe(118);
    for (const { href } of [...SAVED_MAP.flatMap((m) => m.kept), ...PREDICTIONS.flatMap((p) => p.link ?? []), ...MONTH_REVIEW, ...THEMES]) {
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

describe("taste, the month and the Sunday review", () => {
  it("never uses a word the dictionary rules out, and the copy checker catches each one", () => {
    expect(DICTIONARY).toHaveLength(10);
    expect(NEVER_WORDS).toHaveLength(10);
    expect(APP_SETTINGS).toHaveLength(5);
    for (const w of NEVER_WORDS) expect.soft(checkBrandCopy({ caption: w }).length, w).toBeGreaterThan(0);
  });

  it("plans a whole month without repeating a first line, and quotes nobody on a hard subject", () => {
    for (const p of PHASES) {
      const month = weekPlan(new Date(`${p.key}-01T00:00:00Z`), 31).filter((d) => d.date.startsWith(p.key) && d.kind === "post");
      expect(new Set(month.map((d) => d.line)).size, p.key).toBe(month.length);
      expect(checkBrandCopy({ caption: month.map((d) => d.line).join("\n") }).filter((i) => i.rule !== "unfinished"), p.key).toEqual([]);
      if (p.care) expect(month.map((d) => d.line).join()).not.toMatch(/her words/);
    }
  });

  it("marks the strongest of the last seven, and waits until there are enough", () => {
    const post = (n: number, saves: number) => ({ id: n, publishedAt: new Date(2027, 0, n), reach: 1000, shares: 0, saves });
    expect(lastSeven([1, 2, 3].map((n) => post(n, n)))).toBeNull();
    const r = lastSeven([50, 3, 9, 1, 8, 2, 7, 4].map((s, i) => post(i + 1, s)))!;
    expect(r.posts.map((p) => p.id)).toEqual([2, 3, 4, 5, 6, 7, 8]);
    expect(r.posts.filter((p) => p.best).map((p) => p.kept)).toEqual([9, 8, 7]);
    expect(r.quiet?.kept).toBe(1);
    expect(lastSeven([0, 0, 0, 0].map((s, i) => post(i + 1, s)))!.quiet).toBeNull();
  });

  it("keeps a taste rule once and hands it to later drafts", async () => {
    const { db } = await testDb();
    await keepTasteRule(db, "visual", "Leave a third of the post empty.");
    await keepTasteRule(db, "visual", "Leave a third of the post empty.");
    const g = await learnedGuidance(db, ["voice", "visual"]);
    expect(g.match(/Leave a third/g)).toHaveLength(1);
    await expect(keepTasteRule(db, "money", "Charge more for everything.")).rejects.toThrow();
  });

  it("only accepts real pictures, three to ten on each side", () => {
    const pic = "data:image/jpeg;base64,/9j/4AAQ";
    expect(TasteRequest.safeParse({ love: [pic, pic, pic], not: [pic, pic, pic] }).success).toBe(true);
    expect(TasteRequest.safeParse({ love: [pic, pic], not: [pic, pic, pic] }).success).toBe(false);
    expect(TasteRequest.safeParse({ love: ["https://example.com/a.jpg", pic, pic], not: [pic, pic, pic] }).success).toBe(false);
    expect(TasteRequest.safeParse({ love: Array(11).fill(pic), not: [pic, pic, pic] }).success).toBe(false);
  });

  it("keeps lines for later, once each, and never drops one to make room", async () => {
    const { db } = await testDb();
    await keepIdea(db, { kind: "lines", text: " Good girls finish tired. " });
    await keepIdea(db, { kind: "script", text: "One\nTwo" });
    const kept = await keepIdea(db, { kind: "lines", text: "Good girls finish tired." });
    expect(kept.map((i) => i.text)).toEqual(["Good girls finish tired.", "One\nTwo"]);
    expect(await dropIdea(db, kept[0].id)).toHaveLength(1);
    await expect(keepIdea(db, { kind: "lines", text: "  " })).rejects.toThrow("Write something");
    await expect(keepIdea(db, { kind: "nope", text: "x" })).rejects.toThrow();
    await expect(keepIdea(db, { kind: "lines", text: "a".repeat(IDEA_LENGTH + 1) })).rejects.toThrow("too long");
    await setSetting(db, "ideas", Array.from({ length: IDEA_MAX }, (_, n) => ({ id: String(n), kind: "lines" as const, text: String(n), at: "2026-12-28T00:00:00Z" })));
    await expect(keepIdea(db, { kind: "lines", text: "one more" })).rejects.toThrow("Remove one");
    expect(await getIdeas(db)).toHaveLength(IDEA_MAX);
  });

  it("saves the year page without touching ticked steps", async () => {
    const { db } = await testDb();
    const step = PHASES[0].tasks[0].id;
    await setTaskDone(db, step, true);
    await saveYearPage(db, { keep: "  My Fridays. ", rogue: "no" });
    const s = await getStrategy(db);
    expect(s.page).toEqual({ keep: "My Fridays." });
    expect(s.done).toContain(step);
    expect(cleanYearPage({ keep: "a".repeat(5000) }).keep).toHaveLength(600);
  });
});
