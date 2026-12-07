import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import type { Db } from "@/db/client";
import { adMetrics, posts, webMetrics } from "@/db/schema";
import { dashboard } from "@/lib/analytics-dashboard";
import { clearSandboxAnalytics, dataSources, loadSandboxAnalytics } from "@/lib/data-sources";

let db: Db;
beforeEach(async () => {
  ({ db } = await testDb());
});

const today = () => new Date(Date.now() + 10 * 3600_000).toISOString().slice(0, 10);

describe("analytics dashboard", () => {
  it("is empty when nothing is plugged in, and invents nothing", async () => {
    const d = await dashboard(db, { days: 30 });
    expect(d.mode).toBe("empty");
    expect(d.paid).toBeNull();
    expect(d.kpis.every((k) => k.value === 0)).toBe(true);
  });

  it("calculates paid ratios from stored ad rows", async () => {
    await db.insert(adMetrics).values({ platform: "meta", adAccountId: "1", campaignId: "c1", campaignName: "Real campaign", objective: "OUTCOME_SALES", date: today(), currency: "AUD", spend: 100, impressions: 10000, reach: 5000, clicks: 200, linkClicks: 150, conversions: 10, conversionValue: 400, leads: 4, videoViews: 0, isSandbox: false });
    const d = await dashboard(db, { days: 30 });
    expect(d.mode).toBe("real");
    const p = d.paid!.now;
    expect(p.ctr).toBeCloseTo(0.02);
    expect(p.cpc).toBeCloseTo(0.5);
    expect(p.cpm).toBeCloseTo(10);
    expect(p.cpa).toBeCloseTo(10);
    expect(p.roas).toBeCloseTo(4);
    expect(p.cpl).toBeCloseTo(25);
    expect(p.frequency).toBeCloseTo(2);
  });

  it("never mixes test data into real results", async () => {
    await loadSandboxAnalytics(db);
    expect((await dashboard(db, { days: 30 })).mode).toBe("test");
    await db.insert(webMetrics).values({ date: today(), source: "instagram", medium: "social", sessions: 7, engagedSessions: 3, newUsers: 2, keyEvents: 1, isSandbox: false });
    const real = await dashboard(db, { days: 30 });
    expect(real.mode).toBe("real");
    expect(real.web!.now.sessions).toBe(7);
    expect(real.paid).toBeNull();
    expect(real.topPosts.length).toBe(0);
  });

  it("test data fills every section and is fully removed by clear", async () => {
    await loadSandboxAnalytics(db);
    const d = await dashboard(db, { days: 30 });
    expect(d.paid?.campaigns.length).toBeGreaterThan(0);
    expect(d.topPosts.length).toBeGreaterThan(0);
    expect(d.heat.some((row) => row.cells.some((c) => (c.value ?? 0) > 0))).toBe(true);
    expect(Object.keys(d.audience?.age ?? {}).length).toBeGreaterThan(0);
    const testPosts = await db.select().from(posts).where(eq(posts.status, "test_data"));
    expect(testPosts.every((p) => p.isDemo && p.hook.startsWith("[Test]"))).toBe(true);

    await clearSandboxAnalytics(db);
    expect((await dashboard(db, { days: 30 })).mode).toBe("empty");
    expect(await db.select().from(posts).where(eq(posts.status, "test_data"))).toHaveLength(0);
  });

  it("lists every data source with an honest status", async () => {
    const list = await dataSources(db);
    expect(list.length).toBeGreaterThan(10);
    expect(list.some((s) => s.status === "live")).toBe(false);
  });
});
