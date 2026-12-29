import { describe, expect, it } from "vitest";
import { checkBrandCopy } from "@/lib/brand/check";
import { AVA_PERSONA } from "@/lib/ava";
import { FIND_RULES, FIND_STEPS, findChecks, firstSentence } from "@/lib/findable";
import { SEARCH_WORDS } from "@/lib/profile-checks";

const ok = (p: Parameters<typeof findChecks>[0]) => Object.fromEntries(findChecks(p).map((c) => [c.id, c.ok]));
const good = { onScreen: FIND_STEPS[0].example, hook: FIND_STEPS[1].example, caption: `${FIND_STEPS[2].example} It starts small.` };

describe("being found", () => {
  it("passes a post that follows the three steps, using the guide's own examples", () => {
    expect(ok(good)).toEqual({ words: true, hook: true, search: true });
  });

  it("notices a vague cover, a warm-up opening and a first line nobody would search", () => {
    expect(ok({ ...good, onScreen: "Say it louder." }).words).toBe(false);
    for (const hook of ["Hey everyone, welcome back.", "In this video I'll share three things.", "Today we want to talk about marriage.", "Hi."]) expect(ok({ ...good, hook }).hook).toBe(false);
    expect(ok({ ...good, caption: "We need to talk. How to say no without guilt." }).search).toBe(false);
    expect(ok({ ...good, caption: "[Write the caption] how to say no to family" }).search).toBe(false);
  });

  it("asks for a new first line when the caption only repeats the hook", () => {
    const c = findChecks({ ...good, caption: `${good.hook} More here.` }).find((x) => x.id === "search");
    expect(c?.ok).toBe(false);
    expect(c?.tip).toMatch(/repeats the hook/);
  });

  it("recognises the subjects on the owner's own search list", () => {
    for (const w of SEARCH_WORDS) expect(ok({ ...good, onScreen: w.words }).words, w.words).toBe(true);
  });

  it("uses the hook as the on-screen words when there is no design yet", () => {
    expect(ok({ hook: "Your marriage can be lonely.", caption: "" }).words).toBe(true);
  });

  it("reads the first sentence or line only", () => {
    expect(firstSentence("How to say no at work\nThe rest.")).toBe("How to say no at work");
    expect(firstSentence("Is it burnout? Yes.")).toBe("Is it burnout?");
  });

  it("is part of Ava's rules for everything she writes, and keeps to the brand", () => {
    expect(AVA_PERSONA).toContain(FIND_RULES);
    for (const s of FIND_STEPS) expect(checkBrandCopy({ caption: `${s.name}. ${s.what} ${s.example}` }).filter((i) => i.severity === "block")).toEqual([]);
  });
});
