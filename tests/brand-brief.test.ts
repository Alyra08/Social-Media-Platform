import { describe, it, expect, vi } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import { assets, users } from "@/db/schema";
import { brandBrief } from "@/lib/brand/current";
import { SBF_BRAND_BRIEF } from "@/lib/brand/brief";
import { ensureSeed } from "@/lib/seed";

describe("brand brief", () => {
  it("uses the Brand Library copy, so the owner's edits reach every prompt", async () => {
    const { db } = await testDb();
    await ensureSeed(db);
    expect(await brandBrief(db)).toBe(SBF_BRAND_BRIEF);
    const [row] = await db.select().from(assets).where(eq(assets.kind, "guideline"));
    const edited = `${SBF_BRAND_BRIEF}\n\nNew rule from the owner: always mention the Brisbane circle.`;
    await db.update(assets).set({ content: edited, version: 2 }).where(eq(assets.id, row.id));
    expect(await brandBrief(db)).toBe(edited);
    // An edited brief is never overwritten on start-up.
    await ensureSeed(db);
    expect(await brandBrief(db)).toBe(edited);
  });

  it("falls back to the brief in the code if the Library copy is emptied", async () => {
    const { db } = await testDb();
    await ensureSeed(db);
    await db.update(assets).set({ content: "  ", version: 2 }).where(eq(assets.kind, "guideline"));
    expect(await brandBrief(db)).toBe(SBF_BRAND_BRIEF);
  });

  it("brings an unedited Library copy up to date with the code", async () => {
    const { db } = await testDb();
    await ensureSeed(db);
    await db.update(assets).set({ content: "An older brief from November, never edited. ".repeat(10) }).where(eq(assets.kind, "guideline"));
    await ensureSeed(db);
    expect(await brandBrief(db)).toBe(SBF_BRAND_BRIEF);
  });

  it("copes with several pages opening at once on a brand-new setup", async () => {
    const { db } = await testDb();
    vi.stubEnv("SBF_OWNER_EMAIL", "first@test.local");
    vi.stubEnv("SBF_OWNER_PASSWORD", "test-only");
    try {
      await Promise.all([ensureSeed(db), ensureSeed(db), ensureSeed(db)]);
    } finally {
      vi.unstubAllEnvs();
    }
    expect((await db.select().from(users)).filter((u) => u.email === "first@test.local")).toHaveLength(1);
    expect((await db.select().from(assets)).filter((a) => a.kind === "guideline")).toHaveLength(1);
  });

  it("refreshes the seeded colour list when the palette changes", async () => {
    const { db } = await testDb();
    await ensureSeed(db);
    await db.update(assets).set({ content: "signal: #D90F2A" }).where(eq(assets.kind, "colour"));
    await ensureSeed(db);
    const row = (await db.select().from(assets)).find((a) => a.kind === "colour");
    expect(row?.content).toContain("#BC0007");
    expect(row?.content).not.toContain("#D90F2A");
  });
});
