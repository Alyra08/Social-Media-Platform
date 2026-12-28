"use server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import type { Db } from "@/db/client";
import { requireUser } from "@/lib/auth";
import { addConcept, addPerson, bringInLibrary, type Change, changeConcept, draftFromConcept, dropPerson, learnFrom, type PeopleList } from "@/lib/concept-store";

type Done = { ok: string } | { error: string };

async function run(role: "editor" | "owner", job: (db: Db) => Promise<string>): Promise<Done> {
  await requireUser(role);
  try {
    const ok = await job(await getDb());
    revalidatePath("/concepts");
    return { ok };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

const list = (v: FormDataEntryValue | null): unknown => {
  try {
    return JSON.parse(String(v ?? "[]"));
  } catch {
    return [];
  }
};

export async function addConceptAction(f: FormData): Promise<Done> {
  const file = f.get("file");
  return run("editor", async (db) => {
    const c = await addConcept(db, { file: file instanceof File ? file : null, name: String(f.get("name") ?? ""), link: String(f.get("link") ?? ""), why: String(f.get("why") ?? ""), board: String(f.get("board") ?? ""), feed: list(f.get("feed")), likes: list(f.get("likes")), colours: list(f.get("colours")) });
    return `${c.name} is in your Centre.`;
  });
}
export async function changeConceptAction(id: string, change: Change): Promise<Done> {
  return run("editor", async (db) => {
    await changeConcept(db, id, change);
    return "Saved.";
  });
}
export async function draftFromConceptAction(id: string): Promise<Done> {
  const user = await requireUser("editor");
  return run("editor", async (db) => {
    await draftFromConcept(db, user, id);
    revalidatePath("/content");
    return "Your draft is ready in the Content bank.";
  });
}
export async function learnFromAction(id: string): Promise<Done> {
  return run("editor", async (db) => {
    await learnFrom(db, id);
    return "Ava's notes are in.";
  });
}
export async function bringInLibraryAction(): Promise<Done> {
  return run("owner", async (db) => {
    const n = await bringInLibrary(db);
    return `${n} ${n === 1 ? "reference is" : "references are"} in your Centre.`;
  });
}
export async function addPersonAction(input: { name: string; brings: string }, list: PeopleList = "people"): Promise<Done> {
  return run("editor", async (db) => {
    await addPerson(db, input, list === "goodMen" ? "goodMen" : "people");
    revalidatePath("/men");
    return `${input.name.trim()} is on your list.`;
  });
}
export async function dropPersonAction(id: string, list: PeopleList = "people"): Promise<Done> {
  return run("editor", async (db) => {
    await dropPerson(db, id, list === "goodMen" ? "goodMen" : "people");
    revalidatePath("/men");
    return "Taken off your list.";
  });
}
