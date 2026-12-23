import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import { testDb } from "./helpers";
import type { Db } from "@/db/client";
import { assets, designs, newsletterDeliveries, newsletterIssues, notifications, posts, subscribers, type DesignParams } from "@/db/schema";
import { checkBrandCopy } from "@/lib/brand/check";
import { designPng } from "@/lib/design/png";
import { regenerateDesign, reviseDesign } from "@/lib/design/engine";
import { renderDesignSvg } from "@/lib/design/render";
import { instagram, threads } from "@/lib/integrations/adapters";
import { upsertAccount } from "@/lib/integrations/registry";
import { issueHash, sendIssueBatches } from "@/lib/newsletter";
import { finalText, publishDue, publishPost, technicalCheck } from "@/lib/publishing";
import type { Actor } from "@/lib/system";
import { contentHash, decideDesign, editPost } from "@/lib/workflow";

/** Regression tests for the 23 December 2026 review. */
let db: Db;
let owner: Actor;
const PARAMS: DesignParams = { layout: "poster", lead: "signal", canvas: "blush", headline: "Say it out loud.", emphasis: "out loud", motifs: ["heart"], headlineScale: 1, logoScale: 1, textDensity: 1 };

beforeEach(async () => {
  ({ db, owner } = await testDb());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** A post whose copy and design are both approved. */
async function approvedPost(set: Partial<typeof posts.$inferInsert> = {}) {
  const base = { platform: "instagram", format: "post", category: "confidence", treatment: "inspirational", hook: "Say it out loud.", caption: "I rewrote the email four times.", callToAction: "Get the Sunday note", hashtags: ["SimplyBeingFemale"], altText: "Pink card." };
  const [p] = await db.insert(posts).values({ ...base, ...set, status: set.status ?? "scheduled", scheduledAt: set.scheduledAt ?? new Date(Date.now() - 60_000), contentApprovedAt: new Date(), designApprovedAt: new Date() }).returning();
  const [d] = await db.insert(designs).values({ postId: p.id, format: "ig_square", width: 1080, height: 1080, params: PARAMS, svg: renderDesignSvg({ format: "ig_square", params: PARAMS }), source: "ai", status: "approved" }).returning();
  await db.update(posts).set({ approvedContentHash: contentHash(p), approvedDesignId: d.id }).where(eq(posts.id, p.id));
  return { id: p.id, designId: d.id };
}
const postRow = async (id: string) => (await db.query.posts.findFirst({ where: eq(posts.id, id) }))!;
const sandbox = () => upsertAccount(db, "instagram", { accessToken: "sandbox", handle: "@test" }, null, undefined, "sandbox");
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("publishing never gets stuck or repeats itself", () => {
  it("marks a post failed, and still publishes the others, when something breaks mid-publish", async () => {
    await sandbox();
    const broken = await approvedPost({ scheduledAt: new Date(Date.now() - 120_000) });
    await db.update(designs).set({ svg: null }).where(eq(designs.id, broken.designId)); // no artwork: rendering throws
    const fine = await approvedPost();
    await publishDue(db);
    expect((await postRow(broken.id)).status).toBe("failed");
    expect((await postRow(broken.id)).lastError).toMatch(/artwork/);
    expect((await postRow(fine.id)).status).toBe("published");
  });

  it("flags a post left mid-publish by a crash instead of leaving it stuck or posting it twice", async () => {
    await sandbox();
    const old = await approvedPost({ status: "publishing", updatedAt: new Date(Date.now() - 3600_000) });
    const current = await approvedPost({ status: "publishing" });
    await publishDue(db);
    expect((await postRow(old.id)).status).toBe("failed");
    expect((await postRow(old.id)).lastError).toMatch(/check/i);
    expect((await postRow(current.id)).status).toBe("publishing");
    expect((await db.select().from(notifications)).some((n) => n.kind === "publish_failed")).toBe(true);
  });

  it.each([["Instagram", instagram], ["Threads", threads]] as const)("%s: a live post counts as published even if its link can't be fetched", async (_n, adapter) => {
    vi.stubGlobal("fetch", async (url: string) => (String(url).includes("fields=permalink") ? json({ error: "busy" }, 500) : json({ id: "123" })));
    const r = await adapter.publish({ accessToken: "t", handle: "@sbf", externalId: "1" }, { postId: "p", caption: "Hi.", altText: "a", imageUrl: "https://x.test/a.png", imageBytes: null, format: "post", idempotencyKey: "k" });
    expect(r.kind).toBe("published");
  });

  it("a weekly post that was overdue for weeks repeats once, in the future", async () => {
    await sandbox();
    const p = await approvedPost({ recurrence: "weekly", scheduledAt: new Date(Date.now() - 30 * 86400_000) });
    await publishDue(db);
    const next = (await db.select().from(posts)).filter((x) => x.id !== p.id);
    expect(next).toHaveLength(1);
    expect(next[0].scheduledAt!.getTime()).toBeGreaterThan(Date.now());
    expect(next[0].scheduledAt!.getTime()).toBeLessThan(Date.now() + 7 * 86400_000);
  });

  it("a monthly post on the 31st lands on the last day of a shorter month", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-31T02:01:00Z"), toFake: ["Date"] });
    try {
      await sandbox();
      const p = await approvedPost({ recurrence: "monthly", scheduledAt: new Date("2027-01-31T02:00:00Z") });
      await publishPost(db, p.id);
      const next = (await db.select().from(posts)).find((x) => x.id !== p.id);
      expect(next?.scheduledAt?.toISOString()).toBe("2027-02-28T02:00:00.000Z");
    } finally {
      vi.useRealTimers();
    }
  });

  it("drops hashtags rather than cutting an approved caption short on X", async () => {
    const { id } = await approvedPost({ platform: "x", caption: `${"word ".repeat(53)}end.`, hashtags: ["SimplyBeingFemale"] });
    const text = finalText(await postRow(id));
    expect(text.length).toBeLessThanOrEqual(280);
    expect(text).toMatch(/end\.$/);
    const long = await approvedPost({ platform: "x", caption: "word ".repeat(70) });
    expect(technicalCheck(await postRow(long.id)).join(" ")).toMatch(/x allows 280/);
  });
});

describe("approval can't be bypassed", () => {
  it("editing a post waiting for manual publishing needs approval again", async () => {
    const { id } = await approvedPost({ status: "manual_required" });
    const r = await editPost(db, owner, id, { caption: "Something completely different." });
    expect(r.reset).toBe(true);
    expect((await postRow(id)).status).toBe("awaiting_content");
  });

  it("refuses edits while a post is going out", async () => {
    const { id } = await approvedPost({ status: "publishing" });
    await expect(editPost(db, owner, id, { caption: "Changed." })).rejects.toThrow(/being published/);
  });

  it("an approved design can't be changed, replaced or denied behind the post's back", async () => {
    const { designId } = await approvedPost();
    await expect(reviseDesign(db, designId, "make the headline larger")).rejects.toThrow(/approved/);
    await expect(regenerateDesign(db, designId)).rejects.toThrow(/approved/);
    await expect(decideDesign(db, owner, designId, "deny")).rejects.toThrow(/approved/);
    expect((await db.query.designs.findFirst({ where: eq(designs.id, designId) }))?.status).toBe("approved");
  });
});

describe("figures must match their source", () => {
  const blocked = (caption: string, src: string[]) => checkBrandCopy({ caption, sourcedStatements: src }).some((i) => i.rule === "unverified-figure");
  it("checks every figure, and the whole figure", () => {
    expect(blocked("45% of women agree.", ["45% of women"])).toBe(false);
    expect(blocked("Only 5% agree.", ["45% of women"])).toBe(true);
    expect(blocked("45% agree and 99% don't.", ["45% of women"])).toBe(true);
    expect(blocked("45% agree, 12% don't.", ["45% of women", "12% of men"])).toBe(false);
  });
});

describe("designs", () => {
  it("the published image includes the uploaded logo", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbf-logo-"));
    vi.stubEnv("UPLOAD_DIR", dir);
    try {
      fs.writeFileSync(path.join(dir, "logo.svg"), '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="90"><rect width="260" height="90" fill="#00ff00"/></svg>');
      const [logo] = await db.insert(assets).values({ kind: "logo", name: "Logo", path: "logo.svg", mime: "image/svg+xml" }).returning();
      const { designId } = await approvedPost();
      const plain = (await designPng(db, designId)).bytes;
      await db.update(designs).set({ svg: renderDesignSvg({ format: "ig_square", params: PARAMS, logoHref: `/api/files/${logo.id}` }) }).where(eq(designs.id, designId));
      expect((await designPng(db, designId)).bytes.equals(plain)).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("Sunday note", () => {
  it("tries again later when the email provider is busy, instead of dropping the subscriber", async () => {
    vi.stubEnv("EMAIL_SANDBOX", "");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("NEWSLETTER_FROM", "SBF <a@b.co>");
    await db.insert(subscribers).values([1, 2].map((n) => ({ email: `s${n}@test.local`, token: `t${n}`, status: "confirmed" })));
    const draft = { subject: "This week.", preheader: null, intro: "Hello.", closing: null, articleIds: [] as string[] };
    const [issue] = await db.insert(newsletterIssues).values({ ...draft, status: "sending", approvedHash: issueHash(draft), sendRequestedAt: new Date() }).returning();
    let busy = true;
    vi.stubGlobal("fetch", async () => (busy ? json({ message: "Too many requests" }, 429) : json({ id: "ok" })));
    await sendIssueBatches(db);
    expect((await db.query.newsletterIssues.findFirst({ where: eq(newsletterIssues.id, issue.id) }))?.status).toBe("sending");
    busy = false;
    await sendIssueBatches(db);
    const rows = await db.select().from(newsletterDeliveries);
    expect(rows.map((r) => r.status)).toEqual(["sent", "sent"]);
    expect((await db.query.newsletterIssues.findFirst({ where: eq(newsletterIssues.id, issue.id) }))?.status).toBe("sent");
  });
});
