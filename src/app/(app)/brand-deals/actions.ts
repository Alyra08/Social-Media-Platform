"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import type { Db } from "@/db/client";
import { requireUser } from "@/lib/auth";
import { addBrand, dropBrand, setStage } from "@/lib/brand-deals";
import type { Stage } from "@/lib/brand-deals-start";

type Done = { ok: string } | { error: string };
async function run(job: (db: Db) => Promise<void>, ok: string): Promise<Done> {
  await requireUser("editor");
  try {
    await job(await getDb());
    revalidatePath("/brand-deals");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
export async function addBrandAction(input: { name: string; link?: string; why?: string }) {
  return run((db) => addBrand(db, input), "Added to your list.");
}
export async function dropBrandAction(id: string) {
  return run((db) => dropBrand(db, id), "Taken off.");
}
export async function setStageAction(id: string, stage: Stage | null) {
  return run((db) => setStage(db, id, stage), "Saved.");
}
