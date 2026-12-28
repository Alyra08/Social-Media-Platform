"use server";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { dropIdea, keepIdea, type Idea } from "@/lib/ideas";
import type { Again, Result, Test } from "@/lib/again";
import { openAgain, writeReel, type ReelDraft } from "@/lib/reel-writer";
import { dropTest, saveResult, startTest } from "@/lib/tests-kept";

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

async function editor<T extends object>(run: (db: Awaited<ReturnType<typeof getDb>>) => Promise<T>): Promise<T | { error: string }> {
  try {
    await requireUser("editor");
    return await run(await getDb());
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function openAgainAction(post: string): Promise<{ draft: Again } | { error: string }> {
  return editor(async (db) => ({ draft: await openAgain(db, post) }));
}
export async function startTestAction(input: { post: string; way: string; line: string }): Promise<{ tests: Test[] } | { error: string }> {
  return editor(async (db) => ({ tests: await startTest(db, input) }));
}
export async function saveResultAction(id: string, result: Result): Promise<{ tests: Test[] } | { error: string }> {
  return editor(async (db) => ({ tests: await saveResult(db, id, result) }));
}
export async function dropTestAction(id: string): Promise<{ tests: Test[] } | { error: string }> {
  return editor(async (db) => ({ tests: await dropTest(db, id) }));
}
