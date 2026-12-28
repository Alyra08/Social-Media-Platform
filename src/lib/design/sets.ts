import { PARTS, partDays, SIGNATURE } from "../signature";
import { INSTAGRAM_HASHTAGS } from "../constants";
import crypto from "node:crypto";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { designs, posts, type DesignParams } from "@/db/schema";
import { checkBrandCopy } from "../brand/check";
import { recommendTime } from "../scheduling";
import { schedulePost, WorkflowError } from "../workflow";
import { audit, type Actor } from "../system";
import { getAvaConfig, matchKey, pillarForCategory } from "../ava";
import { DESIGN_FORMATS, renderDesignSvg } from "./render";
import { tidyParams } from "./editor-rules";
import { presetByKey, sizeByKey, SIZE_OPTIONS, type SizeOption } from "./presets";
import { draftFromPrompt, logoHref, paramsFromDraft, sendDesignForApproval, type StudioDraft } from "./studio";

/**
 * Post sets: one idea, many platforms. The studio drafts the copy once, then makes a post and a
 * design for each platform size chosen, linked by a set id (Canva's "Magic resize", in brand).
 * Everything starts as a draft; the normal approval safeguards apply to every post in the set.
 */

export { SIZE_OPTIONS, sizeByKey, DEFAULT_SIZES, STYLE_PRESETS, presetByKey, type SizeOption, type StylePreset } from "./presets";

export function applyPreset(params: DesignParams, key: string): DesignParams {
  const p = presetByKey(key);
  return p ? tidyParams({ ...params, ...p.set, motifs: [...p.set.motifs] }) : params;
}

/** Preview SVG for a look, using real words so the owner can compare (rendered small in the browser). */
export function previewSvg(params: DesignParams, format: string) {
  return renderDesignSvg({ format, params });
}

/** Light per-platform adaptation of one draft's copy (lengths and hashtag norms). */
export function adaptCopy(platform: string, d: Pick<StudioDraft, "hook" | "caption" | "callToAction" | "hashtags">) {
  const tags = d.hashtags.map((h) => h.replace(/^#/, ""));
  const hashtags = platform === "linkedin" ? tags.slice(0, 3) : platform === "x" || platform === "threads" || platform === "bluesky" ? tags.slice(0, 2) : platform === "pinterest" || platform === "instagram" ? tags.slice(0, INSTAGRAM_HASHTAGS) : tags;
  let caption = d.caption;
  const limit = platform === "x" ? 240 : platform === "bluesky" ? 260 : platform === "threads" ? 450 : platform === "pinterest" ? 450 : 0;
  if (limit && caption.length > limit) caption = `${caption.slice(0, limit - 1).replace(/\s+\S*$/, "")}…`;
  return { hook: d.hook, caption, callToAction: d.callToAction, hashtags };
}

/** Make a set from one description: a draft post + design for every chosen size. Returns the set id. */
export async function createPostSet(
  db: Db,
  actor: Actor,
  input: {
    prompt: string;
    sizes: string[];
    style?: string;
    /** Content bank: the planned pillar and type win over the draft's guess, and times start from `after`. */
    plan?: { pillar?: string | null; contentType?: string | null; after?: Date };
  },
) {
  const prompt = input.prompt.trim().slice(0, 1200);
  if (!prompt) throw new WorkflowError("Describe the post you want first.");
  const sizes = [...new Set(input.sizes)].map(sizeByKey).filter((s): s is SizeOption => Boolean(s));
  if (!sizes.length) throw new WorkflowError("Choose at least one platform size.");
  if (sizes.length > 12) throw new WorkflowError("Choose up to 12 sizes at once.");

  const { draft, isDemo } = await draftFromPrompt(db, prompt, { platform: sizes[0].platform, format: sizes[0].postFormat });
  let params = paramsFromDraft(draft);
  if (input.style && input.style !== "auto") params = applyPreset(params, input.style);
  const ava = await getAvaConfig(db);
  const pillar =
    matchKey(input.plan?.pillar, ava.pillars) ??
    (isDemo ? pillarForCategory(draft.category, ava.pillars) : (matchKey(draft.pillar, ava.pillars) ?? pillarForCategory(draft.category, ava.pillars)));
  const contentType = matchKey(input.plan?.contentType, ava.types) ?? matchKey(draft.contentType, ava.types);
  const setId = crypto.randomUUID();
  const logo = await logoHref(db);

  for (const s of sizes) {
    const copy = adaptCopy(s.platform, draft);
    const [post] = await db
      .insert(posts)
      .values({
        setId,
        platform: s.platform,
        format: s.postFormat,
        category: draft.category,
        treatment: draft.treatment,
        ...copy,
        altText: draft.altText,
        designConcept: `Made in the design studio from: ${prompt}`,
        pillar,
        contentType,
        author: isDemo ? null : "ava",
        brandIssues: checkBrandCopy(copy),
        isDemo,
        status: "saved",
      })
      .returning();
    const f = DESIGN_FORMATS[s.format];
    await db.insert(designs).values({ postId: post.id, variant: 1, format: s.format, width: f.w, height: f.h, params, svg: renderDesignSvg({ format: s.format, params, logoHref: logo }), source: "studio", status: "draft" });
    // Provisional best time so the set shows in the planner. Only approved, scheduled posts ever publish.
    const rec = await recommendTime(db, { platform: s.platform, category: draft.category, postId: post.id, after: input.plan?.after, includeDrafts: Boolean(input.plan?.after) });
    await db.update(posts).set({ scheduledAt: rec.at, scheduleReason: rec.reason }).where(eq(posts.id, post.id));
  }
  await audit(db, actor, "studio.create_set", "post_set", setId, `${sizes.length} sizes: ${prompt.slice(0, 160)}`);
  return setId;
}

/** The latest working design for each post (draft or newest non-superseded). */
export async function latestDesigns(db: Db, postIds: string[]) {
  if (!postIds.length) return new Map<string, typeof designs.$inferSelect>();
  const rows = await db.select().from(designs).where(and(inArray(designs.postId, postIds), inArray(designs.status, ["draft", "proposed", "approved", "changes_requested", "in_canva"]))).orderBy(desc(designs.createdAt));
  const out = new Map<string, typeof designs.$inferSelect>();
  for (const d of rows) {
    const cur = d.postId ? out.get(d.postId) : undefined;
    if (!d.postId) continue;
    // Prefer the approved design, then the newest working one.
    if (!cur || (d.status === "approved" && cur.status !== "approved")) out.set(d.postId, d);
  }
  return out;
}

export async function setPosts(db: Db, setId: string) {
  return db.select().from(posts).where(eq(posts.setId, setId)).orderBy(asc(posts.createdAt));
}

/** The next n good posting times for a platform, each with its reason. */
export async function bestTimes(db: Db, opts: { platform: string; category: string; postId?: string; n?: number }) {
  const out: { at: Date; reason: string }[] = [];
  let after: Date | undefined;
  for (let i = 0; i < (opts.n ?? 3); i++) {
    const r = await recommendTime(db, { platform: opts.platform, category: opts.category, postId: opts.postId, after });
    if (out.some((o) => o.at.getTime() === r.at.getTime())) break;
    out.push(r);
    after = new Date(r.at.getTime() + 3 * 3600_000);
  }
  return out;
}

/** Send every chosen post in a set for approval in one go. */
export async function sendSetForApproval(db: Db, actor: Actor, setId: string, postIds: string[]) {
  const rows = (await setPosts(db, setId)).filter((p) => postIds.includes(p.id));
  const latest = await latestDesigns(db, rows.map((p) => p.id));
  let sent = 0;
  const problems: string[] = [];
  for (const p of rows) {
    const d = latest.get(p.id);
    if (!d) {
      problems.push(`${p.platform}: no design`);
      continue;
    }
    if (d.status === "approved" || ["awaiting_content", "awaiting_design", "approved_for_publishing", "scheduled", "published"].includes(p.status)) continue;
    try {
      if (d.params) {
        await sendDesignForApproval(db, actor, d.id);
      } else {
        // Uploaded or Canva artwork: the copy goes for approval; the artwork follows once it's approved.
        if (/^\[Write the caption\]/.test(p.caption)) throw new WorkflowError("write the caption first");
        await db.update(posts).set({ status: "awaiting_content", updatedAt: new Date() }).where(eq(posts.id, p.id));
        await audit(db, actor, "studio.send_for_approval", "post", p.id);
      }
      sent++;
    } catch (e) {
      problems.push(`${p.platform}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { sent, problems };
}

/** Schedule every approved post in the set at its own best time. Unapproved posts are left alone. */
export async function scheduleSetAtBestTimes(db: Db, actor: Actor, setId: string) {
  const rows = await setPosts(db, setId);
  let scheduled = 0;
  let waiting = 0;
  for (const p of rows) {
    if (p.status !== "approved_for_publishing") {
      if (!["scheduled", "published"].includes(p.status)) waiting++;
      continue;
    }
    const keep = p.scheduledAt && p.scheduledAt.getTime() > Date.now() + 15 * 60_000;
    const at = keep ? p.scheduledAt! : (await recommendTime(db, { platform: p.platform, category: p.category, storyId: p.storyId, postId: p.id })).at;
    await schedulePost(db, actor, p.id, at, p.accountId);
    scheduled++;
  }
  return { scheduled, waiting };
}

/** Restyle: a new draft version of a design in one of the brand looks. Returns the new design id. */
export async function restyleDesign(db: Db, actor: Actor, designId: string, presetKey: string) {
  const d = await db.query.designs.findFirst({ where: eq(designs.id, designId) });
  if (!d?.params || !d.postId) throw new WorkflowError("Only studio designs can be restyled. Upload or Canva designs can be resized from the library.");
  const params = applyPreset(d.params, presetKey);
  const svg = renderDesignSvg({ format: d.format, params, logoHref: await logoHref(db) });
  if (d.status === "draft") {
    await db.update(designs).set({ params, svg }).where(eq(designs.id, d.id));
    await audit(db, actor, "studio.restyle", "design", d.id, presetKey);
    return d.id;
  }
  const [n] = await db.insert(designs).values({ postId: d.postId, variant: d.variant, format: d.format, width: d.width, height: d.height, params, svg, source: "studio", status: "draft", parentId: d.id }).returning();
  await audit(db, actor, "studio.restyle", "design", n.id, `${presetKey} from ${d.id}`);
  return n.id;
}

function plannedDay(v?: string): Date | null {
  const day = v?.trim();
  const at = day ? new Date(`${day}T19:00:00+10:00`) : null;
  if (at && (Number.isNaN(at.getTime()) || at.getTime() < Date.now())) throw new WorkflowError("Choose today or a later day (posts are planned for 7 pm).");
  return at;
}

/** Write it yourself: an empty draft post and a plain poster to edit, with no AI. Returns the design id. A day keeps it on the planner (7 pm Brisbane). */
export async function blankPost(db: Db, actor: Actor, input: { headline: string; size?: string; day?: string; look?: Partial<DesignParams>; caption?: string; setId?: string; callToAction?: string }) {
  const headline = input.headline.trim().slice(0, 140);
  if (!headline) throw new WorkflowError("Write the headline first.");
  const at = plannedDay(input.day);
  const s = sizeByKey(input.size ?? "") ?? SIZE_OPTIONS[0];
  const f = DESIGN_FORMATS[s.format];
  const params = tidyParams({ layout: "poster", lead: "signal", canvas: "blush", headline, emphasis: "", motifs: ["heart"], headlineScale: 1, logoScale: 1, textDensity: 1, ...input.look });
  const [post] = await db
    .insert(posts)
    .values({
      setId: input.setId ?? crypto.randomUUID(),
      platform: s.platform,
      format: s.postFormat,
      category: "confidence",
      treatment: "inspirational",
      hook: headline,
      caption: input.caption ?? "",
      callToAction: input.callToAction ?? "",
      brandIssues: checkBrandCopy({ hook: headline, caption: input.caption }),
      hashtags: ["SimplyBeingFemale"],
      altText: `Graphic with the words: ${headline}`,
      designConcept: "Written by hand in the design studio",
      isDemo: false,
      status: "saved",
      scheduledAt: at,
      scheduleReason: at ? "The day you chose." : null,
    })
    .returning();
  const [d] = await db
    .insert(designs)
    .values({ postId: post.id, variant: 1, format: s.format, width: f.w, height: f.h, params, svg: renderDesignSvg({ format: s.format, params, logoHref: await logoHref(db) }), source: "studio", status: "draft" })
    .returning();
  await audit(db, actor, "studio.blank", "design", d.id, headline);
  return d.id;
}

/** One woman of The Real Her: four drafts in one set, a week apart when a day is given. */
export async function startEpisode(db: Db, actor: Actor, input: { her: string; day?: string }): Promise<string> {
  const her = input.her.trim().split(/\s+/)[0]?.slice(0, 30) ?? "";
  if (!her) throw new WorkflowError("Write her first name.");
  const days = input.day?.trim() ? partDays(input.day.trim()) : [];
  if (input.day?.trim()) {
    if (!days.length) throw new WorkflowError("Choose a day for part one.");
    plannedDay(days[0]);
  }
  const setId = crypto.randomUUID();
  for (const p of PARTS) {
    await blankPost(db, actor, { headline: p.hook(her), size: "instagram:ig_portrait", day: days[p.n - 1], setId, caption: p.caption(her), callToAction: p.n < 4 ? "Come back next week for the next part." : "Tell us who we should meet next.", look: { ...p.look, headlineScale: 1.4, emphasis: her, label: `${SIGNATURE.name}, part ${p.n}` } });
  }
  return setId;
}

/** Magic resize: copy a design (and its post's copy) into other platform sizes, joined into one set. */
export async function resizeDesign(db: Db, actor: Actor, designId: string, sizeKeys: string[]) {
  const d = await db.query.designs.findFirst({ where: eq(designs.id, designId) });
  if (!d?.postId) throw new WorkflowError("Design not found.");
  const src = await db.query.posts.findFirst({ where: eq(posts.id, d.postId) });
  if (!src) throw new WorkflowError("Post not found.");
  const sizes = [...new Set(sizeKeys)].map(sizeByKey).filter((s): s is SizeOption => Boolean(s));
  if (!sizes.length) throw new WorkflowError("Choose at least one size.");
  const setId = src.setId ?? crypto.randomUUID();
  if (!src.setId) await db.update(posts).set({ setId }).where(eq(posts.id, src.id));
  const logo = await logoHref(db);
  for (const s of sizes) {
    const copy = adaptCopy(s.platform, src);
    const [post] = await db
      .insert(posts)
      .values({
        setId,
        platform: s.platform,
        format: s.postFormat,
        category: src.category,
        treatment: src.treatment,
        ...copy,
        altText: src.altText,
        designConcept: src.designConcept,
        pillar: src.pillar,
        contentType: src.contentType,
        author: src.author,
        brandIssues: checkBrandCopy(copy),
        isDemo: src.isDemo,
        campaignId: src.campaignId,
        storyId: src.storyId,
        briefId: src.briefId,
        status: "saved",
      })
      .returning();
    const f = DESIGN_FORMATS[s.format];
    if (d.params) {
      await db.insert(designs).values({ postId: post.id, variant: 1, format: s.format, width: f.w, height: f.h, params: d.params, svg: renderDesignSvg({ format: s.format, params: d.params, logoHref: logo }), source: "studio", status: "draft", parentId: d.id });
    } else if (d.uploadPath) {
      // Uploaded and Canva artwork can't be re-laid out; it is reused as-is (check the crop in Design approval).
      await db.insert(designs).values({ postId: post.id, variant: 1, format: s.format, width: f.w, height: f.h, uploadPath: d.uploadPath, uploadMime: d.uploadMime, source: d.source === "canva" ? "canva" : "upload", status: "draft", parentId: d.id });
    }
    const rec = await recommendTime(db, { platform: s.platform, category: src.category, postId: post.id });
    await db.update(posts).set({ scheduledAt: rec.at, scheduleReason: rec.reason }).where(eq(posts.id, post.id));
  }
  await audit(db, actor, "studio.resize", "design", d.id, sizes.map((s) => s.key).join(", "));
  return setId;
}

/** Finished artwork (from Canva, an upload or the Concept Centre) becomes a draft post. A day puts it on the planner at 7 pm Brisbane. */
export async function postFromArtwork(db: Db, actor: Actor, a: { title: string; path: string; mime: string | null; w: number; h: number; source: string; size?: string; day?: string; caption?: string; parentId?: string }) {
  const s = sizeByKey(a.size ?? "") ?? SIZE_OPTIONS[0];
  const title = a.title.trim().slice(0, 140) || "Library design";
  const at = plannedDay(a.day);
  const [post] = await db
    .insert(posts)
    .values({
      setId: crypto.randomUUID(),
      platform: s.platform,
      format: s.postFormat,
      category: "confidence",
      treatment: "inspirational",
      hook: /[.?!]$/.test(title) ? title : `${title}.`,
      caption: a.caption ?? "[Write the caption]",
      callToAction: "Get the Sunday note",
      hashtags: ["SimplyBeingFemale"],
      altText: `Design: ${title}`,
      designConcept: `From the library: ${title}`,
      brandIssues: checkBrandCopy({ hook: title, caption: a.caption ?? "[Write the caption]" }),
      isDemo: false,
      status: "saved",
      scheduledAt: at,
      scheduleReason: at ? "The day you chose." : null,
    })
    .returning();
  await db.insert(designs).values({ postId: post.id, format: s.format, width: a.w, height: a.h, uploadPath: a.path, uploadMime: a.mime, source: a.source, status: "draft", parentId: a.parentId ?? null });
  await audit(db, actor, "library.use", "post", post.id, a.source);
  return post.id;
}

/** Start a new draft post from a library image (Canva import or upload): copy the artwork into the post. */
export async function postFromLibraryImage(db: Db, actor: Actor, designId: string, sizeKey: string) {
  const d = await db.query.designs.findFirst({ where: eq(designs.id, designId) });
  if (!d?.uploadPath) throw new WorkflowError("That library item has no image.");
  return postFromArtwork(db, actor, { title: d.templateName ?? "Library design", path: d.uploadPath, mime: d.uploadMime, w: d.width, h: d.height, source: d.source === "canva" ? "canva" : "library", size: sizeKey, parentId: d.id });
}
