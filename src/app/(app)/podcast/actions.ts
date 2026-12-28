"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import type { Db } from "@/db/client";
import { requireUser } from "@/lib/auth";
import { dropGuest, moveGuest, saveGuest } from "@/lib/concept-store";

type Done = { ok: string } | { error: string };
async function run(job: (db: Db) => Promise<void>, ok: string): Promise<Done> {
  await requireUser("editor");
  try {
    await job(await getDb());
    revalidatePath("/podcast");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
export async function saveGuestAction(input: { name: string; why: string }) {
  return run((db) => saveGuest(db, input), "She's on your list.");
}
export async function moveGuestAction(id: string, stage: string) {
  return run((db) => moveGuest(db, id, stage), "Saved.");
}
export async function dropGuestAction(id: string) {
  return run((db) => dropGuest(db, id), "Taken off your list.");
}
