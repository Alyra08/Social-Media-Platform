import { describe, it, expect, beforeEach } from "vitest";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import type { Db } from "@/db/client";
import { designs, posts } from "@/db/schema";
import type { Actor } from "@/lib/system";
import { blankPost, createPostSet, resizeDesign, restyleDesign, sendSetForApproval, scheduleSetAtBestTimes, setPosts, bestTimes, adaptCopy, STYLE_PRESETS } from "@/lib/design/sets";
import { autoFixCopy, reviewCopy, reviewDesign } from "@/lib/brand/review";
import { closestFormat } from "@/lib/canva";

let db: Db;
let owner: Actor;
beforeEach(async () => {
  ({ db, owner } = await testDb());
});

describe("post sets (one idea, many platforms)", () => {
  it("makes a draft post and design for every chosen size, linked by one set id, with best times", async () => {
    const setId = await createPostSet(db, owner, { prompt: "A quote post: choose yourself every single time", sizes: ["instagram:ig_portrait", "instagram:story", "linkedin:linkedin", "x:x"], style: "bold-poster" });
    const rows = await setPosts(db, setId);
    expect(rows.map((p) => p.platform).sort()).toEqual(["instagram", "instagram", "linkedin", "x"]);
    expect(rows.every((p) => p.status === "saved" && p.scheduledAt && p.scheduleReason)).toBe(true);
    const ds = await db.select().from(designs).where(eq(designs.postId, rows[0].id));
    expect(ds[0].status).toBe("draft");
    expect(ds[0].params?.layout).toBe("poster");
    const formats = new Set((await Promise.all(rows.map((p) => db.select().from(designs).where(eq(designs.postId, p.id))))).flat().map((d) => d.format));
    expect([...formats].sort()).toEqual(["ig_portrait", "linkedin", "story", "x"]);
  });

  it("starts a blank post you write yourself, on the day you choose, never marked as sample content", async () => {
    const id = await blankPost(db, owner, { headline: "I just miss you.", day: "2099-12-31" });
    const [d] = await db.select().from(designs).where(eq(designs.id, id));
    const [p] = await db.select().from(posts).where(eq(posts.id, d.postId!));
    expect(d.params?.headline).toBe("I just miss you.");
    expect(p).toMatchObject({ isDemo: false, status: "saved", caption: "", platform: "instagram", format: "post" });
    expect(p.scheduledAt?.toISOString()).toBe("2099-12-31T09:00:00.000Z");
    await expect(blankPost(db, owner, { headline: "Too late.", day: "2020-01-01" })).rejects.toThrow("later day");
    await expect(blankPost(db, owner, { headline: " " })).rejects.toThrow("headline");
  });

  it("never schedules a set until each post is approved", async () => {
    const setId = await createPostSet(db, owner, { prompt: "Poster for the next circle: we saved you a seat", sizes: ["instagram:ig_portrait", "facebook:facebook"] });
    const r = await scheduleSetAtBestTimes(db, owner, setId);
    expect(r.scheduled).toBe(0);
    expect(r.waiting).toBe(2);
    expect((await setPosts(db, setId)).every((p) => p.status !== "scheduled")).toBe(true);
  });

  it("sends a whole set for approval at once (demo captions must be written first)", async () => {
    const setId = await createPostSet(db, owner, { prompt: "A quote post: say it out loud", sizes: ["instagram:ig_portrait", "facebook:facebook"] });
    const ids = (await setPosts(db, setId)).map((p) => p.id);
    const first = await sendSetForApproval(db, owner, setId, ids);
    expect(first.sent).toBe(0);
    expect(first.problems.length).toBe(2);
    await db.update(posts).set({ caption: "I rewrote the email four times. Who taught you to ask for less?" }).where(eq(posts.setId, setId));
    const second = await sendSetForApproval(db, owner, setId, ids);
    expect(second.sent).toBe(2);
    expect((await setPosts(db, setId)).every((p) => p.status === "awaiting_content")).toBe(true);
  });

  it("restyles into a brand look and resizes into other platforms in the same set", async () => {
    const setId = await createPostSet(db, owner, { prompt: "A quote post: come as you are", sizes: ["instagram:ig_portrait"] });
    const [p] = await setPosts(db, setId);
    const [d] = await db.select().from(designs).where(eq(designs.postId, p.id));
    const sameId = await restyleDesign(db, owner, d.id, "quote-card");
    expect(sameId).toBe(d.id); // drafts are restyled in place
    expect((await db.query.designs.findFirst({ where: eq(designs.id, d.id) }))?.params?.layout).toBe("quote");
    await resizeDesign(db, owner, d.id, ["pinterest:pinterest", "threads:x"]);
    const rows = await setPosts(db, setId);
    expect(rows.map((r) => r.platform).sort()).toEqual(["instagram", "pinterest", "threads"]);
  });

  it("offers several distinct best times with reasons", async () => {
    const times = await bestTimes(db, { platform: "instagram", category: "humour", n: 3 });
    expect(times.length).toBeGreaterThanOrEqual(2);
    expect(new Set(times.map((t) => t.at.getTime())).size).toBe(times.length);
    expect(times[0].reason).toMatch(/Brisbane/);
  });

  it("adapts copy per platform (hashtag norms, X length)", () => {
    const long = "word ".repeat(80);
    const x = adaptCopy("x", { hook: "h.", caption: long, callToAction: "Join the circle", hashtags: ["a", "b", "c", "d"] });
    expect(x.caption.length).toBeLessThanOrEqual(240);
    expect(x.hashtags.length).toBe(2);
    expect(adaptCopy("linkedin", { hook: "h.", caption: "c", callToAction: "x", hashtags: ["a", "b", "c", "d", "e"] }).hashtags.length).toBe(3);
  });

  it("has only on-brand looks (no Marigold-led text on lights)", () => {
    expect(STYLE_PRESETS.every((s) => s.set.lead !== "tangerine" && s.set.motifs.length <= 2)).toBe(true);
  });
});

describe("brand review", () => {
  it("scores copy, lists the checklist and fixes mechanics safely", () => {
    const r = reviewCopy("Unlock your journey with us! 🎉 Click here");
    expect(r.score).toBeLessThan(70);
    expect(r.checklist.find((c) => c.label.startsWith("No exclamation"))?.ok).toBe(false);
    expect(r.fixed).toBe("Open your path with us. Read the full story");
    const ok = reviewCopy("Who taught you to ask for less? ✦");
    expect(ok.score).toBe(100);
    expect(ok.fixed).toBeNull();
  });
  it("keeps capitalisation when swapping words", () => {
    expect(autoFixCopy("Empowering women").text).toBe("Backing women");
  });
  it("checks image shape, resolution and size per platform", () => {
    const good = reviewDesign({ w: 1080, h: 1350, bytes: 900_000, target: "ig_portrait" });
    expect(good.score).toBe(100);
    const bad = reviewDesign({ w: 800, h: 800, bytes: 12 * 1024 * 1024, target: "story" });
    expect(bad.checklist.filter((c) => !c.ok).length).toBe(3);
  });
  it("matches imported images to the closest standard format", () => {
    expect(closestFormat(1080, 1920)).toMatch(/story|reel_cover/);
    expect(closestFormat(1200, 630)).toMatch(/facebook|linkedin/);
    expect(closestFormat(1000, 1500)).toBe("pinterest");
  });
});
