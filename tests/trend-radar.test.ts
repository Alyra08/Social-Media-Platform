import { describe, it, expect, vi, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import type { Db } from "@/db/client";
import { notifications, posts, trendSignals } from "@/db/schema";
import type { Actor } from "@/lib/system";

// Simulate live mode: the search returns two real URLs. The model reports four trends: one well sourced,
// one low fit, one citing a URL the search never returned, and one sensitive with a caution.
const scan = { n: 0 };
vi.mock("@/lib/ai/client", async (orig) => {
  const real = await orig<typeof import("@/lib/ai/client")>();
  return {
    ...real,
    aiEnabled: () => true,
    webResearch: vi.fn(async () => ({
      notes: "notes",
      hits: [
        { url: "https://www.example-trends.com/soft-strength", title: "Soft strength is the new gym talk" },
        { url: "https://news.example.org/friend-dates?utm_source=x", title: "Friend dates go mainstream" },
      ],
    })),
    structured: vi.fn(async (opts: { task: string }) => {
      if (/emerging and rising social trends/.test(opts.task)) {
        scan.n++;
        return {
          signals: [
            signal("Soft strength", scan.n === 1 ? "emerging" : "rising", "high", ["https://www.example-trends.com/soft-strength/"]),
            signal("Mean girl edit", "rising", "low", ["https://www.example-trends.com/soft-strength"]),
            signal("Invented trend", "emerging", "high", ["https://made-up.example.com/x"]),
            { ...signal("Friend dates", "emerging", "medium", ["https://news.example.org/friend-dates"]), caution: "Keep it light; loneliness is real for some." },
          ],
        };
      }
      // Drafting a post set from a trend.
      return {
        category: "relationships", treatment: "inspirational", hook: "Strong looks soft sometimes.", caption: "Strength training in your forties is not about punishment.",
        callToAction: "Join the circle", hashtags: ["SimplyBeingFemale"], altText: "Graphic", headline: "Strong looks soft sometimes.", emphasis: "soft",
        poster: null, script: null, layout: "poster", lead: "signal", canvas: "blush", motifs: ["arch"], pillar: "say-it-out-loud", contentType: "quote-poster",
      };
    }),
  };
});

function signal(name: string, stage: string, fit: string, sourceUrls: string[]) {
  return { name, summary: `${name} summary.`, whyNow: "Creators posting daily since Monday.", stage, fit, platforms: ["TikTok", "Instagram"], pillar: "Practical courage", angle: `SBF's take on ${name}.`, caution: null, sourceUrls };
}

let db: Db;
let owner: Actor;
beforeEach(async () => {
  ({ db, owner } = await testDb());
  scan.n = 0;
});

describe("trend radar", () => {
  it("keeps only well-fitting trends that a real search result backs, and flags new ones", async () => {
    const { runTrendRadar } = await import("@/lib/trend-radar");
    const r = await runTrendRadar(db);
    expect(r).toMatchObject({ ok: true, fresh: 2, updated: 0 });
    const rows = await db.select().from(trendSignals);
    expect(rows.map((s) => s.name).sort()).toEqual(["Friend dates", "Soft strength"]);
    const soft = rows.find((s) => s.name === "Soft strength")!;
    expect(soft.pillar).toBe("practical-courage");
    expect(soft.platforms).toEqual(["tiktok", "instagram"]);
    expect(soft.sources).toEqual([{ url: "https://www.example-trends.com/soft-strength", title: "Soft strength is the new gym talk" }]);
    expect(rows.find((s) => s.name === "Friend dates")!.caution).toMatch(/loneliness/);
    const [n] = await db.select().from(notifications).where(eq(notifications.kind, "trend_spotted"));
    expect(n.title).toBe("2 new trends spotted");
    expect(n.requiresAttention).toBe(true);
  });

  it("tracks a trend across scans instead of duplicating it, and respects a dismissal", async () => {
    const { runTrendRadar, liveSignals, setSignalStatus } = await import("@/lib/trend-radar");
    await runTrendRadar(db);
    const friend = (await db.select().from(trendSignals).where(eq(trendSignals.key, "friend-dates")))[0];
    await setSignalStatus(db, owner, friend.id, "dismissed");
    const second = await runTrendRadar(db);
    expect(second).toMatchObject({ fresh: 0, updated: 2 });
    const rows = await db.select().from(trendSignals);
    expect(rows).toHaveLength(2);
    const soft = rows.find((s) => s.key === "soft-strength")!;
    expect(soft.timesSeen).toBe(2);
    expect(soft.stage).toBe("rising");
    expect(rows.find((s) => s.key === "friend-dates")!.status).toBe("dismissed");
    expect((await liveSignals(db)).map((s) => s.key)).toEqual(["soft-strength"]);
  });

  it("drops trends not seen recently from the live list", async () => {
    const { runTrendRadar, liveSignals, LIVE_DAYS } = await import("@/lib/trend-radar");
    await runTrendRadar(db);
    await db.update(trendSignals).set({ lastSeen: new Date(Date.now() - (LIVE_DAYS + 1) * 86400_000) }).where(eq(trendSignals.key, "soft-strength"));
    expect((await liveSignals(db)).map((s) => s.key)).toEqual(["friend-dates"]);
  });

  it("feeds live trends into every draft Ava writes", async () => {
    const { runTrendRadar } = await import("@/lib/trend-radar");
    const { avaGuidance } = await import("@/lib/ava");
    expect(await avaGuidance(db)).not.toContain("EMERGING RIGHT NOW");
    await runTrendRadar(db);
    const g = await avaGuidance(db);
    expect(g).toContain("EMERGING RIGHT NOW");
    expect(g).toContain("Soft strength (emerging, tiktok/instagram)");
    expect(g).toContain("Caution: Keep it light");
  });

  it("joins a trend as a draft post set for approval, never publishing anything", async () => {
    const { runTrendRadar, draftFromSignal } = await import("@/lib/trend-radar");
    await runTrendRadar(db);
    const soft = (await db.select().from(trendSignals).where(eq(trendSignals.key, "soft-strength")))[0];
    const setId = await draftFromSignal(db, owner, soft.id, ["instagram:ig_portrait", "instagram:story"]);
    const ps = await db.select().from(posts).where(eq(posts.setId, setId));
    expect(ps).toHaveLength(2);
    expect(ps.every((p) => p.status === "saved" && p.pillar === "practical-courage")).toBe(true);
    const after = (await db.select().from(trendSignals).where(eq(trendSignals.id, soft.id)))[0];
    expect(after.status).toBe("used");
    expect(after.setId).toBe(setId);
  });
});
