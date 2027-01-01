import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { checkCaption, checkLine, checkScript, LEFT_OUT, MONTH_LINES, rankLines, reuse, SHAPES, shapeOf, standouts, starter, storyRun, weekPlan, withDrafts } from "@/lib/reels";
import { getProfileDone, setProfileDone } from "@/lib/profile";
import { checkBio, PROFILE_CHECKS } from "@/lib/profile-checks";
import { COMMENTS, FIRST_MESSAGES, REPLY_ORDER, TALKING_LIMITS } from "@/lib/talking";
import { writeReel } from "@/lib/reel-writer";
import { LEAD_IN, PHASES } from "@/lib/strategy-plan";
import { testDb } from "./helpers";

const failed = (notes: { ok: boolean; text: string }[]) => notes.filter((n) => !n.ok).map((n) => n.text);

describe("ways to start", () => {
  it("recognises every example as its own shape", () => {
    for (const s of SHAPES) expect(shapeOf(s.example)?.id, s.example).toBe(s.id);
    expect(shapeOf("Content strategy matters.")).toBeNull();
  });

  it("follows the brand in everything it shows", () => {
    for (const t of [...SHAPES.flatMap((s) => [s.example, s.onScreen, s.use, s.care]), ...Object.values(MONTH_LINES).flatMap((m) => Object.values(m))]) {
      expect(checkBrandCopy({ caption: t }).filter((i) => i.rule !== "unfinished").map((i) => i.detail), t).toEqual([]);
    }
    expect(JSON.stringify([SHAPES, LEFT_OUT, MONTH_LINES])).not.toMatch(/!|—|\p{Extended_Pictographic}/u);
  });

  it("has first lines for every month, and they pass their own checks for kindness and pace", () => {
    expect(Object.keys(MONTH_LINES)).toEqual([LEAD_IN, ...PHASES].map((p) => p.key));
    for (const m of Object.values(MONTH_LINES)) for (const l of Object.values(m)) {
      const c = checkLine(l);
      expect(c.notes[0].ok, l).toBe(true);
      expect(c.notes[1].ok, l).toBe(true);
      expect(c.notes[2].ok, l).toBe(true);
    }
  });
});

describe("the next seven days", () => {
  it("starts today in Brisbane, with a post every day and a letter on Sunday", () => {
    // 20:00 UTC on Sunday 3 January is already Monday in Brisbane.
    const week = weekPlan(new Date("2027-01-03T20:00:00Z"));
    expect(week.map((d) => d.label)).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
    expect(week[0].date).toBe("2027-01-04");
    expect(new Set(week.map((d) => d.name)).size).toBe(7);
    expect(week.every((d) => d.line && d.ending && d.format)).toBe(true);
    expect(week.filter((d) => d.note).map((d) => d.label)).toEqual(["Sunday"]);
    expect(week[4].ending).toBe(PHASES[0].question);
  });

  it("shows a post that's already on the calendar in place of the suggestion", () => {
    const week = weekPlan(new Date("2027-01-03T20:00:00Z"));
    const mine = withDrafts(week, [{ id: "p1", date: "2027-01-05", hook: "My own line.", format: "Carousel", ending: "And you?" }, { id: "p2", date: "2027-01-08", hook: "Moved.", format: "Post", ending: "", concept: "Your words. One picture." }]);
    expect(mine[1]).toMatchObject({ draft: "p1", line: "My own line.", name: "Say it out loud" });
    expect(mine[0]).toEqual(week[0]);
    expect(mine[4].name).toBe("Your words");
  });

  it("changes issue when the month does, and covers the last days of December before it", () => {
    expect(new Set(weekPlan(new Date("2027-01-29T00:00:00Z")).map((d) => d.phase.key))).toEqual(new Set(["2027-01", "2027-02"]));
    expect(weekPlan(new Date("2026-12-28T00:00:00Z")).map((d) => d.phase.key)).toEqual([...Array(4).fill("2026-12"), ...Array(3).fill("2027-01")]);
  });
});

describe("checking a first line", () => {
  it("puts pressure, bait and blame last", () => {
    const ranked = rankLines("Comment GUIDE and I'll send it to you\nYou're doing it wrong.\nYou sit in the car for ten minutes before you go inside.\nHey everyone, today I wanted to talk about loneliness");
    expect(ranked[0].line).toMatch(/^You sit/);
    expect(ranked.slice(2).every((r) => !r.notes[0].ok)).toBe(true);
    expect(failed(checkLine("Hey everyone, welcome").notes).join()).toMatch(/warms up/);
  });

  it("doesn't mistake ordinary words for bait", () => {
    expect(checkLine("I read every comment you leave.").notes[0].ok).toBe(true);
    expect(checkLine("Your comment made my day.").notes[0].ok).toBe(true);
  });
});

describe("timing a script", () => {
  it("adds the beats up and says what to cut", () => {
    const s = checkScript(Array(10).fill("This is a line with exactly ten words in it.").join("\n"), 15);
    expect(s.beats).toHaveLength(10);
    expect(s.total).toBeCloseTo(40, 0);
    expect(failed(s.notes).join()).toMatch(/seconds over/);
  });

  it("counts gaps, asks for a closing question and handles an empty box", () => {
    const s = checkScript(starter("You laughed at the table and felt miles away.", "Is it only me?", "Reel"), 30);
    expect(s.gaps).toBe(3);
    expect(s.notes.some((n) => n.ok && /ends with a question/.test(n.text))).toBe(true);
    expect(checkScript("  ", 30).notes).toEqual([]);
  });

  it("asks for support details on hard subjects", () => {
    expect(failed(checkScript("He was abusive. What helped you?", 30).notes).join()).toMatch(/1800 737 732/);
    expect(failed(checkCaption("Coercive control is hard to name. What helped? Lifeline is 13 11 14.").notes).join()).not.toMatch(/support details/);
  });
});

describe("checking a caption", () => {
  it("shows what's visible before the cut", () => {
    const c = checkCaption(`${"word ".repeat(40)}\nMore.`);
    expect(c.hidden).toBe(true);
    expect(c.shown.length).toBeLessThanOrEqual(125);
    expect(failed(c.notes).join()).toMatch(/cut off/);
    expect(checkCaption("Short and clear. Is it only me?").hidden).toBe(false);
  });
});

describe("what's working", () => {
  const post = (hook: string, shares: number, reach = 1000) => ({ hook, reach, shares, saves: 0 });
  it("waits for enough posts, then compares with your middle one", () => {
    expect(standouts([post("a", 1)])).toBeNull();
    const s = standouts([post("a", 10), post("b", 10), post("c", 10), post("d", 12), post("Nobody tells you this.", 50), post("no reach", 9, 0)])!;
    expect(s).toHaveLength(1);
    expect(s[0].times).toBe(5);
    expect(s[0].shape?.id).toBe("nobody-says");
    expect(standouts(Array(6).fill(post("a", 0)))).toEqual([]);
  });
});

describe("one longer piece, used again", () => {
  it("finds lines that stand alone and gives each a day", () => {
    const p = reuse("Hello everyone and welcome back to the note. I told everyone I was fine for a year. You sit in the car for ten minutes. Hurry, only 3 spots left for this one. Yes.");
    expect(p.map((x) => x.day).sort()).toEqual(["Fri", "Mon"]);
    expect(p.some((x) => /Hurry|welcome/.test(x.line))).toBe(false);
    expect(reuse("")).toEqual([]);
  });
});

describe("the profile and the conversations", () => {
  it("ticks and clears one check at a time, and refuses unknown ones", async () => {
    const { db } = await testDb();
    expect(new Set(PROFILE_CHECKS.map((c) => c.id)).size).toBe(12);
    await setProfileDone(db, "face", true);
    await setProfileDone(db, "link", true);
    await setProfileDone(db, "face", false);
    expect(await getProfileDone(db)).toEqual(["link"]);
    await expect(setProfileDone(db, "nothing", true)).rejects.toThrow();
  });

  it("checks a bio for length, for her, and for a next step", () => {
    expect(failed(checkBio("For the woman who's fine, and isn't.\nThe Sunday note, below."))).toEqual([]);
    expect(failed(checkBio("Founder | Speaker | Coach | Mum " + "x".repeat(150)))).toHaveLength(4);
  });

  it("keeps to the brand in every line she might copy", () => {
    const all = [...PROFILE_CHECKS.flatMap((c) => [c.name, c.good]), ...COMMENTS.flatMap((c) => [c.say, c.example]), ...FIRST_MESSAGES.map((m) => m.text), ...REPLY_ORDER.map((r) => r.what), ...storyRun("Who?").map((s) => s.what), TALKING_LIMITS];
    for (const t of all) expect(checkBrandCopy({ caption: t }).filter((i) => i.rule !== "unfinished").map((i) => i.detail), t).toEqual([]);
    expect(all.join()).not.toMatch(/!|—/);
  });
});

describe("Ava's drafts", () => {
  it("refuses an empty idea or a length that isn't offered", async () => {
    const { db } = await testDb();
    await expect(writeReel(db, { idea: "", format: "Reel", seconds: 30 })).rejects.toThrow(/idea/);
    await expect(writeReel(db, { idea: "Lonely in a full room", format: "Reel", seconds: 500 })).rejects.toThrow(/lengths/);
  });
});
