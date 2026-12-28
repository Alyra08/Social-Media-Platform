"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { addOwnWord, dropOwnWord } from "@/lib/concept-store";

type Done = { ok: string } | { error: string };
async function run(job: () => Promise<void>, ok: string): Promise<Done> {
  await requireUser("editor");
  try {
    await job();
    revalidatePath("/human");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
export async function addOwnWordAction(text: string) {
  return run(async () => addOwnWord(await getDb(), text), "Kept. Ava will learn from it.");
}
export async function dropOwnWordAction(id: string) {
  return run(async () => dropOwnWord(await getDb(), id), "Taken off.");
}
