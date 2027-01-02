"use server";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import type { Entry } from "@/lib/resonates";
import { dropEntry, type NewEntry, saveEntry } from "@/lib/resonates-store";

async function editor(run: (db: Awaited<ReturnType<typeof getDb>>) => Promise<Entry[]>): Promise<{ entries: Entry[] } | { error: string }> {
  try {
    await requireUser("editor");
    return { entries: await run(await getDb()) };
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** Keeps one post and its numbers. Nothing here posts, follows or contacts anyone. */
export async function saveEntryAction(input: NewEntry) {
  return editor((db) => saveEntry(db, input));
}
export async function dropEntryAction(id: string) {
  return editor((db) => dropEntry(db, id));
}
