import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import { designs } from "@/db/schema";
import type { DesignParams } from "@/db/schema";
import { rerenderProposedDesigns } from "@/lib/design/engine";

describe("saved drafts and a new palette", () => {
  it("redraws drafts in the current colours but never approved artwork", async () => {
    const { db } = await testDb();
    const params: DesignParams = { layout: "editorial", lead: "signal", canvas: "white", headline: "Take the room.", emphasis: "room", motifs: [], headlineScale: 1, logoScale: 1, textDensity: 1 };
    const old = '<svg fill="#D90F2A"/>';
    const add = async (status: string, source: string) => (await db.insert(designs).values({ format: "ig_square", width: 1080, height: 1080, params, svg: old, status, source }).returning())[0].id;
    const svg = async (id: string) => (await db.select().from(designs).where(eq(designs.id, id)))[0].svg;
    const [draft, approved, canva] = [await add("draft", "studio"), await add("approved", "studio"), await add("draft", "canva")];
    await rerenderProposedDesigns(db);
    expect(await svg(draft)).toContain("#BC0007");
    expect(await svg(approved)).toBe(old);
    expect(await svg(canva)).toBe(old);
  });
});
