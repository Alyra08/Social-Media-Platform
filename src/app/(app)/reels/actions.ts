"use server";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { dropIdea, keepIdea, type Idea } from "@/lib/ideas";
import { writeReel, type ReelDraft } from "@/lib/reel-writer";

/** Ava drafts one Reel or carousel. Nothing is saved or posted: it goes back into the writing boxes to be edited. */
export async function writeReelAction(input: { idea: string; format: string; seconds: number }): Promise<{ draft: ReelDraft } | { error: string }> {
  try {
    await requireUser("editor");
    return { draft: await writeReel(await getDb(), input) };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** Keeps what's in the writing box for another day. It isn't approved, scheduled or posted. */
export async function keepIdeaAction(input: { kind: string; text: string }): Promise<{ ideas: Idea[] } | { error: string }> {
  try {
    await requireUser("editor");
    return { ideas: await keepIdea(await getDb(), input) };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function dropIdeaAction(id: string): Promise<{ ideas: Idea[] } | { error: string }> {
  try {
    await requireUser("editor");
    return { ideas: await dropIdea(await getDb(), id) };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
