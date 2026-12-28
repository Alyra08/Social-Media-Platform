"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import type { Db } from "@/db/client";
import { requireUser } from "@/lib/auth";
import { addTrial, dropTrial, tickReady } from "@/lib/widen";

type Done = { ok: string } | { error: string };
async function run(job: (db: Db) => Promise<void>, ok: string): Promise<Done> {
  await requireUser("editor");
  try {
    await job(await getDb());
    revalidatePath("/widen");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
export async function tickReadyAction(id: string, on: boolean) {
  return run((db) => tickReady(db, id, on), "Saved.");
}
export async function addTrialAction(input: { name: string; spent: number; reached: number; follows: number; kept: number }) {
  return run((db) => addTrial(db, input), "Saved. Now you've got something to compare.");
}
export async function dropTrialAction(id: string) {
  return run((db) => dropTrial(db, id), "Taken off.");
}
