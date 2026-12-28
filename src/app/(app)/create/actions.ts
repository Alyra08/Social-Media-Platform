"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { DesignParams } from "@/db/schema";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { act } from "@/lib/flash";
import { brandBrief } from "@/lib/brand/current";
import { eq } from "drizzle-orm";
import { designs, posts } from "@/db/schema";
import { reviewCopy, reviewDesign, type CopyReview, type DesignReview } from "@/lib/brand/review";
import { refineWithPrompt, saveFromEditor, sendDesignForApproval, studioCreate, type EditorSave } from "@/lib/design/studio";
import { blankPost, createPostSet, postFromLibraryImage, postFromArtwork, resizeDesign, restyleDesign, startEpisode, scheduleSetAtBestTimes, sendSetForApproval } from "@/lib/design/sets";
import { designPng } from "@/lib/design/png";
import { DESIGN_FORMATS } from "@/lib/design/render";
import { closestFormat, importCanvaToLibrary } from "@/lib/canva";
import { saveUpload } from "@/lib/files";
import { imageSize } from "@/lib/image-size";
import { audit } from "@/lib/system";
import { recommendTime } from "@/lib/scheduling";
import { schedulePost } from "@/lib/workflow";

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** AI studio: description + size → draft post and design → open in the editor. */
export async function studioCreateAction(f: FormData) {
  let id = "";
  await act(
    "editor",
    async ({ db, user }) => {
      id = await studioCreate(db, user, { prompt: String(f.get("prompt") ?? ""), format: String(f.get("format") ?? "ig_portrait") });
    },
    ["/create"],
  );
  if (id) redirect(`/create/${id}`);
}

/** Write it yourself: a blank post, no AI → straight into the editor. */
export async function blankPostAction(f: FormData) {
  let id = "";
  await act(
    "editor",
    async ({ db, user }) => {
      id = await blankPost(db, user, { headline: String(f.get("headline") ?? ""), size: String(f.get("size") ?? ""), day: String(f.get("day") ?? "") });
    },
    ["/create", "/library", "/planner"],
  );
  if (id) redirect(`/create/${id}`);
}

export async function saveEditorAction(designId: string, payload: EditorSave): Promise<{ ok: boolean; id?: string; message: string }> {
  try {
    const user = await requireUser("editor");
    const db = await getDb();
    const r = await saveFromEditor(db, user, designId, payload);
    revalidatePath("/design");
    revalidatePath("/content");
    return { ok: true, id: r.id, message: r.copyReset ? "Saved. The copy changed after approval, so it needs approving again." : r.id !== designId ? "Saved as a new version. The approved design is unchanged." : "Saved." };
  } catch (e) {
    return { ok: false, message: msg(e) };
  }
}

export async function sendForApprovalAction(designId: string, payload: EditorSave): Promise<{ ok: boolean; id?: string; message: string }> {
  try {
    const user = await requireUser("editor");
    const db = await getDb();
    const r = await saveFromEditor(db, user, designId, payload);
    const message = await sendDesignForApproval(db, user, r.id);
    revalidatePath("/", "layout");
    return { ok: true, id: r.id, message };
  } catch (e) {
    return { ok: false, message: msg(e) };
  }
}

export async function refineAction(params: DesignParams, prompt: string): Promise<{ ok: boolean; params?: DesignParams; changes: string[]; message?: string }> {
  try {
    await requireUser("editor");
    const r = await refineWithPrompt(params, prompt.slice(0, 600), await brandBrief(await getDb()));
    return { ok: true, params: r.params, changes: r.changes };
  } catch (e) {
    return { ok: false, changes: [], message: msg(e) };
  }
}

export type ReviewState = ({ text: string; kind: "caption" | "headline" | "email" } & CopyReview) | null;

/** Review mode: score any copy against the brand brief, with a checklist and safe automatic fixes. */
export async function reviewCopyAction(_prev: ReviewState, f: FormData): Promise<ReviewState> {
  await requireUser("viewer");
  const text = String(f.get("copy") ?? "").slice(0, 5000);
  const kind = (["caption", "headline", "email"].includes(String(f.get("kind"))) ? String(f.get("kind")) : "caption") as "caption" | "headline" | "email";
  if (!text.trim()) return null;
  return { text, kind, ...reviewCopy(text, kind) };
}

export type DesignReviewState = ({ name: string; w: number; h: number; target: string } & DesignReview) | { error: string } | null;

/** Review mode, design tab: check an uploaded image or an existing design against a platform standard. */
export async function reviewDesignAction(_prev: DesignReviewState, f: FormData): Promise<DesignReviewState> {
  try {
    await requireUser("viewer");
    const target = String(f.get("target") ?? "ig_portrait");
    const file = f.get("file");
    if (file instanceof File && file.size) {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return { error: "Upload a PNG, JPEG or WebP image." };
      const bytes = Buffer.from(await file.arrayBuffer());
      const dims = imageSize(bytes);
      if (!dims) return { error: "Couldn't read that image's size. Try a PNG or JPEG." };
      return { name: file.name, ...dims, target, ...reviewDesign({ ...dims, bytes: bytes.length, target }) };
    }
    const designId = String(f.get("designId") ?? "");
    if (!designId) return { error: "Upload an image or choose one of your designs." };
    const db = await getDb();
    const d = await db.query.designs.findFirst({ where: eq(designs.id, designId) });
    if (!d) return { error: "Design not found." };
    const { bytes } = await designPng(db, d.id);
    return { name: d.templateName ?? DESIGN_FORMATS[d.format]?.label ?? d.format, w: d.width, h: d.height, target, ...reviewDesign({ w: d.width, h: d.height, bytes: bytes.length, target, params: d.params }) };
  } catch (e) {
    return { error: msg(e) };
  }
}

/* ───────────── Post sets ───────────── */

/** Create mode: one description → a draft for every chosen platform size → the set page. */
export async function createSetAction(f: FormData) {
  let setId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      setId = await createPostSet(db, user, { prompt: String(f.get("prompt") ?? ""), sizes: f.getAll("sizes").map(String), style: String(f.get("style") ?? "auto") });
    },
    ["/create", "/library", "/planner"],
  );
  if (setId) redirect(`/create/set/${setId}`);
}

export async function sendSetAction(setId: string, f: FormData) {
  await act(
    "editor",
    async ({ db, user }) => {
      const ids = f.getAll("posts").map(String);
      if (!ids.length) return "Tick the sizes to send first.";
      const r = await sendSetForApproval(db, user, setId, ids);
      return `${r.sent} sent for approval.${r.problems.length ? ` Not sent: ${r.problems.join("; ")}.` : ""}`;
    },
    ["/create", "/content", "/design", "/"],
  );
}

export async function scheduleSetAction(setId: string) {
  await act(
    "owner",
    async ({ db, user }) => {
      const r = await scheduleSetAtBestTimes(db, user, setId);
      if (!r.scheduled) return r.waiting ? `Nothing scheduled yet: ${r.waiting} still need content and design approval.` : "Everything in this set is already scheduled or published.";
      return `${r.scheduled} scheduled at their best times.${r.waiting ? ` ${r.waiting} still waiting for approval.` : ""}`;
    },
    ["/create", "/planner", "/publishing"],
  );
}

/** Publishing page: schedule every approved post, from any set, at its best time in one go. */
export async function scheduleAllApprovedAction() {
  await act(
    "owner",
    async ({ db, user }) => {
      const rows = await db.select().from(posts).where(eq(posts.status, "approved_for_publishing"));
      let done = 0;
      const problems: string[] = [];
      for (const p of rows) {
        try {
          const keep = p.scheduledAt && p.scheduledAt.getTime() > Date.now() + 15 * 60_000;
          const at = keep ? p.scheduledAt! : (await recommendTime(db, { platform: p.platform, category: p.category, storyId: p.storyId, postId: p.id })).at;
          await schedulePost(db, user, p.id, at, p.accountId);
          done++;
        } catch (e) {
          problems.push(`${p.platform}: ${msg(e)}`);
        }
      }
      return `${done} scheduled at their best times.${problems.length ? ` Not scheduled: ${problems.join("; ")}.` : ""}`;
    },
    ["/publishing", "/planner", "/"],
  );
}

/** Choose one of the suggested times for a post (kept as its planned slot; it publishes only once approved and scheduled). */
export async function pickTimeAction(postId: string, iso: string) {
  await act(
    "editor",
    async ({ db, user }) => {
      const at = new Date(iso);
      if (Number.isNaN(at.getTime()) || at.getTime() < Date.now()) return "Choose a time in the future.";
      const p = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
      if (!p) return "Post not found.";
      if (p.status === "scheduled") return "Already scheduled. Change it in the planner.";
      await db.update(posts).set({ scheduledAt: at, updatedAt: new Date() }).where(eq(posts.id, postId));
      await audit(db, user, "post.pick_time", "post", postId, iso);
      return "Time saved. It goes out then once it's approved and scheduled.";
    },
    ["/create", "/planner"],
  );
}

/* ───────────── Restyle and resize ───────────── */

export async function restyleAction(designId: string, preset: string) {
  let id = "";
  await act("editor", async ({ db, user }) => {
    id = await restyleDesign(db, user, designId, preset);
  }, ["/create", "/library"]);
  if (id) redirect(`/create?mode=restyle&design=${id}`);
}

export async function resizeAction(f: FormData) {
  let setId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      setId = await resizeDesign(db, user, String(f.get("designId") ?? ""), f.getAll("sizes").map(String));
    },
    ["/create", "/library", "/planner"],
  );
  if (setId) redirect(`/create/set/${setId}`);
}

/* ───────────── Library ───────────── */

export async function uploadToLibraryAction(f: FormData) {
  await act(
    "editor",
    async ({ db, user }) => {
      const file = f.get("file");
      if (!(file instanceof File) || !file.size) return "Choose an image to upload.";
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return "Upload a PNG, JPEG or WebP image.";
      const saved = await saveUpload(file);
      const dims = imageSize(Buffer.from(await file.arrayBuffer())) ?? { w: 1080, h: 1080 };
      await db.insert(designs).values({ postId: null, format: closestFormat(dims.w, dims.h), width: dims.w, height: dims.h, uploadPath: saved.relPath, uploadMime: saved.mime, source: "upload", status: "library", isTemplate: true, templateName: (String(f.get("name") ?? "").trim() || file.name.replace(/\.\w+$/, "")).slice(0, 200) });
      await audit(db, user, "library.upload", "design", null, file.name);
      return "Added to your library.";
    },
    ["/library"],
  );
}

export async function useLibraryImageAction(f: FormData) {
  let postId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      postId = await postFromLibraryImage(db, user, String(f.get("designId") ?? ""), String(f.get("size") ?? "instagram:ig_portrait"));
    },
    ["/library", "/content"],
  );
  if (postId) redirect(`/content?tab=saved#${postId}`);
}

export async function importCanvaAction(f: FormData) {
  await act(
    "editor",
    async ({ db, user }) => {
      await importCanvaToLibrary(db, user, String(f.get("canvaId") ?? ""), String(f.get("title") ?? "Canva design"), String(f.get("editUrl") ?? "") || undefined);
      return "Imported from Canva into your library.";
    },
    ["/library"],
  );
}

/** Signature series: four drafts for one woman, all in one set. */
export async function startEpisodeAction(f: FormData) {
  let setId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      if (f.get("yes") !== "on") throw new Error("Ask her first, then tick the box.");
      setId = await startEpisode(db, user, { her: String(f.get("her") ?? ""), day: String(f.get("day") ?? "") });
      return "Four drafts are ready for her words.";
    },
    ["/series", "/content", "/planner", "/library"],
  );
  if (setId) redirect(`/create/set/${setId}`);
}

/** Made in Canva, downloaded, dropped here: the picture becomes a draft post at the size chosen. */
export async function canvaDropAction(f: FormData) {
  let postId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      const file = f.get("file");
      if (!(file instanceof File) || !file.size) throw new Error("Choose the picture you downloaded from Canva.");
      if (!/^image\/(png|jpeg)$/.test(file.type)) throw new Error("Download it from Canva as a PNG or JPG, then add it here.");
      const title = String(f.get("title") ?? "").trim();
      if (!title) throw new Error("Write the first line of the post.");
      const saved = await saveUpload(file);
      const dims = imageSize(Buffer.from(await file.arrayBuffer())) ?? { w: 1080, h: 1350 };
      postId = await postFromArtwork(db, user, { title, path: saved.relPath, mime: saved.mime, ...dims, source: "canva", size: String(f.get("size") ?? ""), day: String(f.get("day") ?? "") });
    },
    ["/create", "/content", "/planner"],
  );
  if (postId) redirect(`/content?tab=saved#${postId}`);
}

/** With Canva connected: bring a design in and start its post in one step. */
export async function canvaUseAction(f: FormData) {
  let postId = "";
  await act(
    "editor",
    async ({ db, user }) => {
      const id = await importCanvaToLibrary(db, user, String(f.get("canvaId") ?? ""), String(f.get("title") ?? "Canva design"), String(f.get("editUrl") ?? "") || undefined);
      postId = await postFromLibraryImage(db, user, id, String(f.get("size") ?? "instagram:ig_portrait"));
    },
    ["/create", "/library", "/content"],
  );
  if (postId) redirect(`/content?tab=saved#${postId}`);
}

/** "Write with Ava": a fresh caption for this post in the brand voice (needs the AI key). */
export async function avaCaptionAction(input: { platform: string; format: string; headline: string; caption: string; idea: string }): Promise<{ ok: boolean; copy?: { hook: string; caption: string; callToAction: string; hashtags: string[]; altText: string }; message?: string }> {
  try {
    await requireUser("editor");
    const { writeCaptionAsAva } = await import("@/lib/ava-writer");
    const db = await getDb();
    const copy = await writeCaptionAsAva(db, input);
    return { ok: true, copy };
  } catch (e) {
    return { ok: false, message: msg(e) };
  }
}
