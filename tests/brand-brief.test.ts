import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import { assets } from "@/db/schema";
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
});
