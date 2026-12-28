import { INSTAGRAM_HASHTAGS } from "./constants";
import { and, eq, inArray, isNull, lt, lte } from "drizzle-orm";
import type { Db } from "@/db/client";
import { accounts, posts } from "@/db/schema";
import { adapterFor, credentialsFor, NON_NETWORK } from "./integrations/registry";
import type { PublishResult } from "./integrations/types";
import { designPng } from "./design/png";
import { publicDesignUrl } from "./files";
import { assertPublishable, WorkflowError } from "./workflow";
import { audit, logActivity, notify, SYSTEM, type Actor } from "./system";

const MAX_ATTEMPTS = 3;
/** A publish takes seconds; one still "publishing" after this long was interrupted (e.g. the studio was closed). */
const INTERRUPTED_AFTER_MS = 15 * 60_000;
const TEXT_LIMITS: Record<string, number> = { instagram: 2200, facebook: 63206, tiktok: 2200, linkedin: 3000, pinterest: 500, threads: 500, x: 280, bluesky: 300, youtube: 5000 };

/** Build the final platform-specific text: caption + CTA + hashtags, respecting platform norms. */
export function finalText(p: typeof posts.$inferSelect): string {
  const tags = p.hashtags.length ? `\n\n${p.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}` : "";
  const cta = p.callToAction && !p.caption.includes(p.callToAction) ? `\n\n${p.callToAction}.` : "";
  const join = (...parts: string[]) => parts.join("").replace(/\.\.$/, ".");
  const full = join(p.caption, cta, tags);
  if (p.platform !== "x" && p.platform !== "bluesky") return full;
  // Short networks: leave out the hashtags, then the call to action, before ever cutting the approved caption.
  // A caption that is too long on its own is reported by technicalCheck.
  return [full, join(p.caption, cta), p.caption].find((t) => t.length <= TEXT_LIMITS[p.platform]) ?? p.caption;
}

/** Platform technical checks before attempting to publish. */
export function technicalCheck(p: typeof posts.$inferSelect): string[] {
  const problems: string[] = [];
  const text = finalText(p);
  const limit = TEXT_LIMITS[p.platform];
  if (limit && text.length > limit) problems.push(`Text is ${text.length} characters; ${p.platform} allows ${limit}.`);
  if (p.platform === "instagram" && p.hashtags.length > INSTAGRAM_HASHTAGS) problems.push(`Instagram allows at most ${INSTAGRAM_HASHTAGS} hashtags.`);
  if (!p.altText && !NON_NETWORK.includes(p.platform)) problems.push("Alt text is missing.");
  return problems;
}

/**
 * Publish one post now. Uses an atomic status claim so a post can never be published twice
 * (duplicate publishing prevention), and never marks a manual post as published until the
 * owner confirms the live URL.
 */
export async function publishPost(db: Db, postId: string, actor: Actor = SYSTEM): Promise<{ status: string; detail?: string }> {
  const claimed = await db
    .update(posts)
    .set({ status: "publishing", updatedAt: new Date() })
    .where(and(eq(posts.id, postId), inArray(posts.status, ["scheduled", "approved_for_publishing", "failed"])))
    .returning();
  const p = claimed[0];
  if (!p) return { status: "skipped", detail: "Already being published or not publishable." };

  const revert = async (status: string, set: Partial<typeof posts.$inferInsert> = {}) => {
    await db.update(posts).set({ status, updatedAt: new Date(), ...set }).where(eq(posts.id, p.id));
  };

  try {
    assertPublishable({ ...p, status: "scheduled" });
  } catch (e) {
    await revert("awaiting_content", { lastError: (e as Error).message });
    await notify(db, "publish_failed", "Publishing blocked: approval missing", (e as Error).message, `/content`);
    await logActivity(db, "publish", "skipped", `${p.id}: ${(e as Error).message}`);
    return { status: "blocked", detail: (e as Error).message };
  }

  const tech = technicalCheck(p);
  if (tech.length) {
    await revert("failed", { lastError: tech.join(" ") });
    await notify(db, "publish_failed", `Can't publish: ${p.hook}`, tech.join(" "), "/publishing");
    return { status: "failed", detail: tech.join(" ") };
  }

  // Newsletter / community content and platforms without direct API publishing → manual.
  const acc = p.accountId
    ? await db.query.accounts.findFirst({ where: eq(accounts.id, p.accountId) })
    : await db.query.accounts.findFirst({ where: and(eq(accounts.platform, p.platform), eq(accounts.status, "connected")) });
  const adapter = acc ? adapterFor(acc.mode === "sandbox" ? "sandbox" : acc.platform) : undefined;

  if (p.isDemo && acc && adapter && acc.mode !== "sandbox" && !NON_NETWORK.includes(p.platform)) {
    await revert("failed", { lastError: "Demo content can only be published to a sandbox account." });
    return { status: "failed", detail: "Demo content can't go to a live account." };
  }

  if (NON_NETWORK.includes(p.platform) || !acc || !adapter) {
    const instructions = NON_NETWORK.includes(p.platform)
      ? `This ${p.platform === "newsletter" ? "Sunday note section" : "community prompt"} is ready. Copy it into your email tool or community space, then confirm it here.`
      : `No connected ${p.platform} account. Connect one in Integrations, or publish manually: download the approved design, paste the caption, then confirm with the live URL.`;
    await revert("manual_required", { manualInstructions: instructions });
    await notify(db, "manual_publish_needed", `Ready to publish manually: ${p.hook}`, instructions, "/publishing");
    await logActivity(db, "publish", "skipped", `${p.id}: manual (${p.platform})`);
    return { status: "manual_required", detail: instructions };
  }

  let result: PublishResult;
  try {
    const art = p.approvedDesignId ? await designPng(db, p.approvedDesignId) : null;
    result = await adapter.publish(credentialsFor(acc), {
      postId: p.id,
      caption: finalText(p),
      altText: p.altText,
      imageUrl: p.approvedDesignId ? publicDesignUrl(p.approvedDesignId) : null,
      imageBytes: art?.bytes ?? null,
      imageMime: art?.mime,
      format: p.format,
      idempotencyKey: p.idempotencyKey ?? `${p.id}:v${p.version}`,
    });
  } catch (e) {
    // Missing artwork, a disconnected account, an unreadable token: report it rather than leaving the post stuck.
    result = { kind: "failed", error: e instanceof Error ? e.message : String(e), retryable: false };
  }

  const attempts = p.publishAttempts + 1;
  if (result.kind === "published") {
    await revert("published", { liveUrl: result.url, externalId: result.externalId, publishedAt: new Date(), publishAttempts: attempts, lastError: null, accountId: acc.id });
    await audit(db, actor, "post.published", "post", p.id, result.url);
    await notify(db, "post_published", `Published on ${adapter.name}${acc.mode === "sandbox" ? " (sandbox)" : ""}`, p.hook, result.url);
    await logActivity(db, "publish", "ok", `${p.platform} ${result.url}`);
    await scheduleRecurrence(db, p);
    return { status: "published", detail: result.url };
  }
  if (result.kind === "manual") {
    await revert("manual_required", { manualInstructions: result.instructions, publishAttempts: attempts });
    await notify(db, "manual_publish_needed", `Publish manually on ${adapter.name}`, result.instructions, "/publishing");
    return { status: "manual_required", detail: result.instructions };
  }
  // failed
  if (result.retryable && attempts < MAX_ATTEMPTS) {
    await revert("scheduled", { publishAttempts: attempts, lastError: result.error, scheduledAt: new Date(Date.now() + attempts * 5 * 60_000) });
    await logActivity(db, "publish", "failed", `${p.id} attempt ${attempts}, retrying: ${result.error}`);
    return { status: "retrying", detail: result.error };
  }
  await revert("failed", { publishAttempts: attempts, lastError: result.error });
  await notify(db, "publish_failed", `Publishing failed on ${adapter.name}`, result.error, "/publishing");
  await logActivity(db, "publish", "failed", `${p.id}: ${result.error}`);
  return { status: "failed", detail: result.error };
}

/** Owner confirms a manual publication with its live URL (never assumed). */
export async function confirmManualPublish(db: Db, actor: Actor, postId: string, liveUrl: string) {
  const p = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
  if (!p || p.status !== "manual_required") throw new WorkflowError("This post isn't waiting for manual publication.");
  if (!/^https?:\/\//.test(liveUrl)) throw new WorkflowError("Enter the live post URL.");
  await db.update(posts).set({ status: "published", liveUrl, publishedAt: new Date(), updatedAt: new Date() }).where(eq(posts.id, postId));
  await audit(db, actor, "post.confirm_manual_publish", "post", postId, liveUrl);
  await scheduleRecurrence(db, p);
}

/** The next repeat after `from` that is still ahead, so time offline never causes a burst of catch-up posts. */
function nextOccurrence(from: Date, recurrence: string, now = Date.now()): Date | null {
  if (recurrence !== "weekly" && recurrence !== "monthly") return null;
  const local = new Date(from.getTime() + 10 * 3600_000); // Brisbane, no daylight saving
  for (let i = 1; ; i++) {
    const next = new Date(local);
    if (recurrence === "weekly") next.setUTCDate(local.getUTCDate() + 7 * i);
    else {
      // The 31st becomes the last day of a shorter month, never the start of the one after.
      const lastDay = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + i + 1, 0)).getUTCDate();
      next.setUTCMonth(local.getUTCMonth() + i, Math.min(local.getUTCDate(), lastDay));
    }
    const at = new Date(next.getTime() - 10 * 3600_000);
    if (at.getTime() > now) return at;
  }
}

async function scheduleRecurrence(db: Db, p: typeof posts.$inferSelect) {
  if (!p.recurrence || !p.scheduledAt) return;
  const next = nextOccurrence(p.scheduledAt, p.recurrence);
  if (!next) return;
  const { id: _i, createdAt: _c, updatedAt: _u, ...rest } = p;
  void _i; void _c; void _u;
  // The recurring copy keeps the same approved content and design; any edit resets approval.
  await db.insert(posts).values({ ...rest, status: "scheduled", scheduledAt: next, publishedAt: null, liveUrl: null, externalId: null, publishAttempts: 0, lastError: null, manualInstructions: null, idempotencyKey: `${p.id}:recur:${next.toISOString()}` });
}

/** Posts cut off mid-publish may or may not have gone out, so the owner checks; they are never re-sent automatically. */
async function flagInterrupted(db: Db) {
  const lastError = "Publishing was interrupted. Check the network to see whether it went out before trying again.";
  const stuck = await db
    .update(posts)
    .set({ status: "failed", lastError, updatedAt: new Date() })
    .where(and(eq(posts.status, "publishing"), lt(posts.updatedAt, new Date(Date.now() - INTERRUPTED_AFTER_MS))))
    .returning({ id: posts.id, hook: posts.hook });
  for (const p of stuck) {
    await notify(db, "publish_failed", `Check whether this went out: ${p.hook}`, lastError, "/publishing");
    await logActivity(db, "publish", "failed", `${p.id}: interrupted`);
  }
}

/** A post for last night shouldn't go out the next afternoon because the computer was off. Weekly and monthly ones still go. */
const TOO_LATE_MS = 3 * 3600_000;
async function holdMissed(db: Db) {
  const missed = await db
    .update(posts)
    .set({ status: "approved_for_publishing", updatedAt: new Date() })
    .where(and(eq(posts.status, "scheduled"), isNull(posts.recurrence), eq(posts.publishAttempts, 0), lt(posts.scheduledAt, new Date(Date.now() - TOO_LATE_MS))))
    .returning({ id: posts.id, hook: posts.hook });
  for (const p of missed) {
    await notify(db, "publish_failed", `Missed its time: ${p.hook}`, "The studio was closed when this was due, so it hasn't gone out. Pick a new time, or publish it now.", "/publishing");
    await logActivity(db, "publish", "skipped", `${p.id}: missed its time`);
  }
}

/** Called every minute by the scheduler. */
export async function publishDue(db: Db) {
  await flagInterrupted(db);
  await holdMissed(db);
  const due = await db.select({ id: posts.id }).from(posts).where(and(eq(posts.status, "scheduled"), lte(posts.scheduledAt, new Date())));
  const out = [];
  for (const d of due) out.push(await publishPost(db, d.id));
  return out;
}
