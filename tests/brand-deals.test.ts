import { afterEach, describe, expect, it, vi } from "vitest";
import { AVA_PERSONA } from "@/lib/ava";
import { addBrand, dropBrand, getBrandDeals, setStage, steadyWeeks } from "@/lib/brand-deals";
import { BRAND_GROUPS, BRANDS, BRAND_POST_RULES, needsAdLabel, NOT_YET, READY_WORDS } from "@/lib/brand-deals-start";
import { posts } from "@/db/schema";
import { postScore } from "@/lib/design/editor-rules";
import { assertSbfAccount } from "@/lib/integrations/registry";
import { testDb } from "./helpers";

afterEach(() => vi.unstubAllEnvs());

describe("brand deals", () => {
  it("lists each brand once, with a real page and a question to ask", () => {
    const names = [...BRANDS, ...NOT_YET].map((b) => b.name);
    expect(new Set(names).size).toBe(names.length);
    for (const b of BRANDS) {
      expect(b.href).toMatch(/^https:\/\//);
      expect(b.ask.length).toBeGreaterThan(20);
      expect(BRAND_GROUPS.some((g) => g.name === b.group)).toBe(true);
    }
  });

  it("keeps her own brands and where each one is up to", async () => {
    const { db } = await testDb();
    await addBrand(db, { name: "  Corner  Bakery ", link: "example.com", why: "The bread." });
    await expect(addBrand(db, { name: "corner bakery" })).rejects.toThrow(/already/);
    await expect(addBrand(db, { name: "boody" })).rejects.toThrow(/already/);
    await expect(addBrand(db, { name: " " })).rejects.toThrow(/name/);
    const [own] = (await getBrandDeals(db)).own;
    expect(own).toMatchObject({ name: "Corner Bakery", link: "https://example.com/", why: "The bread." });
    await setStage(db, own.id, "love");
    await setStage(db, "boody", "applied");
    await expect(setStage(db, "nobody", "love")).rejects.toThrow(/list/);
    await expect(setStage(db, "boody", "rich" as never)).rejects.toThrow(/Choose/);
    await dropBrand(db, own.id);
    expect(await getBrandDeals(db)).toEqual({ own: [], stages: { boody: "applied" } });
    await setStage(db, "boody", null);
    expect((await getBrandDeals(db)).stages).toEqual({});
  });

  it("counts the weeks she has really posted", async () => {
    const { db } = await testDb();
    expect(await steadyWeeks(db)).toEqual([0, 0, 0, 0]);
    const now = new Date();
    const post = (days: number, status = "published", isDemo = false) => ({ platform: "instagram", format: "post", category: "friendship", hook: "Hi", caption: "Hi.", callToAction: "Tell us", status, isDemo, publishedAt: new Date(now.getTime() - days * 86400_000) });
    await db.insert(posts).values([post(1), post(2), post(3), post(9), post(27), post(40), post(1, "scheduled"), post(1, "published", true)]);
    expect(await steadyWeeks(db, now)).toEqual([3, 1, 0, 1]);
  });

  it("asks for a clear label on anything paid or gifted, and only then", () => {
    expect(needsAdLabel("Use my code SBF10 for tea.")).toBe(true);
    expect(needsAdLabel("Lovely tea, gifted by Love Tea.")).toBe(true);
    expect(needsAdLabel("#ad Love Tea sent me this for free.")).toBe(false);
    expect(needsAdLabel("I bought this myself and nobody asked me to post it.")).toBe(false);
    expect(needsAdLabel("She was a gifted student, and lonely.")).toBe(false);
    expect(needsAdLabel(`Use my code. ${"Tea ".repeat(60)} #ad`)).toBe(true);
    expect(needsAdLabel(READY_WORDS.find((w) => w.id === "gift")!.text)).toBe(false);
    const params = { headline: "Tea with a friend.", body: "" } as Parameters<typeof postScore>[0];
    const copy = { hook: "Nobody warns you.", caption: "Use my code SBF10.", callToAction: "", hashtags: [], altText: "" } as unknown as Parameters<typeof postScore>[1];
    expect(postScore(params, copy, "instagram", []).checks.some((c) => c.key === "ad")).toBe(true);
    expect(postScore(params, { ...copy, caption: "Tea with a friend." }, "instagram", []).checks.some((c) => c.key === "ad")).toBe(false);
  });

  it("gives Ava the same rules", () => expect(AVA_PERSONA).toContain(BRAND_POST_RULES));
});

describe("only SBF's own accounts", () => {
  it("lets SBF in and turns a personal account away", () => {
    vi.stubEnv("SBF_ACCOUNTS", "");
    for (const h of ["@simplybeingfemale", "@simply.being.female_", "Simply Being Female", "@sbf_community", "SBF"]) expect(() => assertSbfAccount("instagram", h)).not.toThrow();
    for (const h of ["@jane.citizen", "Jane Citizen", "@msbfoster", ""]) expect(() => assertSbfAccount("instagram", h)).toThrow(/nothing was connected/);
    vi.stubEnv("SBF_ACCOUNTS", "@herroom, @another");
    expect(() => assertSbfAccount("instagram", "@HerRoom")).not.toThrow();
  });

  it("allows LinkedIn only as a company page", () => {
    vi.stubEnv("LINKEDIN_ORGANIZATION_URN", "");
    expect(() => assertSbfAccount("linkedin", "Jane Citizen")).toThrow();
    vi.stubEnv("LINKEDIN_ORGANIZATION_URN", "urn:li:organization:1");
    expect(() => assertSbfAccount("linkedin", "Jane Citizen")).not.toThrow();
  });
});
