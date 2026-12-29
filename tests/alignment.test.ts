import { beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { jobLocks, notifications, posts } from "@/db/schema";
import type { Db } from "@/db/client";
import { alignmentDue, alignmentGuidance, cleanFindings, getChecks, runAlignmentCheck, setFindingStatus } from "@/lib/alignment";
import { FIRST_CHECK, keyPoints, PLATFORM_FOCUS, strength } from "@/lib/alignment-start";
import { checkBrandCopy } from "@/lib/brand/check";
import { setSetting } from "@/lib/system";
import { testDb } from "./helpers";

const ai = vi.hoisted(() => ({ on: true, prompt: "" }));
const finding = (over: object = {}) => ({ area: "women", topic: "Friendship", found: "Found \u2014 out.", change: "Do this.", verdict: "adjust", forAva: "Be warm.", place: "design", postNumber: null, sourceUrls: ["https://www.abs.gov.au/x/"], ...over });
vi.mock("@/lib/ai/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/ai/client")>()),
  aiEnabled: () => ai.on,
  webResearch: vi.fn(async (o: { prompt: string }) => {
    ai.prompt = o.prompt;
    return { notes: "n", hits: [{ url: "https://www.abs.gov.au/x", title: "ABS" }] };
  }),
  structured: vi.fn(async () => ({ summary: "Holds up.", points: [{ finding: 1, text: "Friends first \u2014 always." }, { finding: 2, text: "Made up." }, { finding: 9, text: "Nothing behind it." }], findings: [finding(), finding({ area: "found", topic: "Made up", sourceUrls: ["https://nowhere.example/x"] })] })),
}));

let db: Db;
const at = (iso: string) => new Date(iso);
beforeEach(async () => {
  ({ db } = await testDb());
  ai.on = true;
});

describe("the daily check", () => {
  it("keeps only findings backed by a page the search returned, and tells the owner", async () => {
    expect(await runAlignmentCheck(db, at("2026-12-29T00:00:00Z"))).toMatchObject({ ok: true, findings: 1 });
    const { checks } = await getChecks(db);
    expect(checks[0]).toMatchObject({ day: "2026-12-29", findings: [{ topic: "Friendship", found: "Found, out.", link: { href: "/create" } }] });
    expect(checks.at(-1)).toBe(FIRST_CHECK);
    expect((await db.select().from(notifications)).some((n) => n.link === "/strategy#today")).toBe(true);
    // Platforms, search and trends are always part of the question, with one looked at closely each day.
    expect(ai.prompt).toContain(PLATFORM_FOCUS[2]);
    expect(ai.prompt).toMatch(/ranking, recommendations, search/);
    // Running again on the same day replaces that day's check.
    await runAlignmentCheck(db, at("2026-12-29T05:00:00Z"));
    expect((await getChecks(db)).checks).toHaveLength(2);
  });

  it("gives short dot points, only where a sourced finding stands behind them", async () => {
    await runAlignmentCheck(db, at("2026-12-29T00:00:00Z"));
    const [today] = (await getChecks(db)).checks;
    expect(keyPoints(today)).toEqual([{ text: "Friends first, always.", about: "2026-12-29-1" }]);
    expect(keyPoints(today, ["2026-12-29-1"])).toEqual([]);
    // An older check without points still gets them, from what it said to do.
    expect(keyPoints({ ...today, points: undefined })).toEqual([{ text: "Friendship. Do this.", about: "2026-12-29-1" }]);
    expect(keyPoints(FIRST_CHECK).every((p) => FIRST_CHECK.findings.some((f) => f.id === p.about))).toBe(true);
    expect(checkBrandCopy({ caption: keyPoints(FIRST_CHECK).map((p) => p.text).join(" ") })).toEqual([]);
  });

  it("never changes a post", async () => {
    const [p] = await db.insert(posts).values({ platform: "instagram", format: "post", category: "confidence", hook: "h", caption: "c", callToAction: "x" }).returning();
    await runAlignmentCheck(db, at("2026-12-29T00:00:00Z"));
    expect((await db.select().from(posts).where(eq(posts.id, p.id)))[0]).toEqual(p);
  });

  it("links a finding to the post it's about", () => {
    const seen = new Map([["https://www.abs.gov.au/x", { url: "https://www.abs.gov.au/x", title: "ABS" }]]);
    const f = finding({ postNumber: 1 }) as Parameters<typeof cleanFindings>[0][number];
    expect(cleanFindings([f], seen, "2026-12-29", ["abc"])[0].link?.href).toBe("/create/abc");
    expect(cleanFindings([{ ...f, postNumber: 9 }], seen, "2026-12-29", ["abc"])[0].link?.href).toBe("/create");
  });

  it("steers new drafts, except with findings that were turned down or are out of date", async () => {
    const now = at("2026-12-28T02:00:00Z");
    expect(await alignmentGuidance(db, now)).toContain("five hashtags at most");
    await setFindingStatus(db, "2026-12-28-hashtags", "dismissed");
    expect(await alignmentGuidance(db, now)).not.toContain("five hashtags at most");
    await setFindingStatus(db, "2026-12-28-hashtags", null);
    expect(await alignmentGuidance(db, now)).toContain("five hashtags at most");
    expect(await alignmentGuidance(db, at("2027-01-05T02:00:00Z"))).toBe("");
    await expect(setFindingStatus(db, "nope", "done")).rejects.toThrow();
  });

  it("catches up once a day, after 6:45 am in Brisbane, only when it's switched on", async () => {
    expect(await alignmentDue(db, at("2026-12-28T02:00:00Z"))).toBe(false); // today's is already here
    expect(await alignmentDue(db, at("2026-12-28T20:30:00Z"))).toBe(false); // 6:30 am
    const morning = at("2026-12-28T21:00:00Z"); // 7 am
    expect(await alignmentDue(db, morning)).toBe(true);
    ai.on = false;
    expect(await alignmentDue(db, morning)).toBe(false);
    ai.on = true;
    await db.insert(jobLocks).values({ name: "alignment:daily", lockedUntil: new Date(0), lastRunAt: morning });
    expect(await alignmentDue(db, at("2026-12-29T01:00:00Z"))).toBe(false); // tried today, even if it failed
    expect(await alignmentDue(db, at("2026-12-29T21:00:00Z"))).toBe(true);
    await setSetting(db, "automationEnabled", false);
    expect(await alignmentDue(db, at("2026-12-29T21:00:00Z"))).toBe(false);
  });

  it("judges a source by who published it", () => {
    expect(strength([{ url: "https://www.aihw.gov.au/a" }])).toBe("strong");
    expect(strength([{ url: "https://www.sydney.edu.au/a" }])).toBe("strong");
    expect(strength([{ url: "https://developers.google.com/a" }])).toBe("strong");
    expect(strength([{ url: "https://fakegov.au.example.com/a" }])).toBe("single");
    expect(strength([{ url: "https://blog.com/a" }, { url: "https://www.blog.com/b" }])).toBe("single");
    expect(strength([{ url: "https://a.com" }, { url: "https://b.com" }])).toBe("several");
  });

  it("writes the first check in SBF's voice", () => {
    const words = JSON.stringify(FIRST_CHECK);
    expect(words).not.toMatch(/\u2014|!|\b(empower|unlock|elevate)/i);
    for (const f of FIRST_CHECK.findings) expect(checkBrandCopy({ caption: `${f.topic}. ${f.change}` }).filter((i) => i.severity === "block")).toEqual([]);
    expect(new Set(FIRST_CHECK.findings.map((f) => f.id)).size).toBe(FIRST_CHECK.findings.length);
  });
});
