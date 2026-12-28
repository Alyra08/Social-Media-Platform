import type { Db } from "@/db/client";
import { getSetting, setSetting } from "./system";

/** Lines, scripts and captions the owner has kept from the writing desk. Nothing here is approved, scheduled or posted. */
export const IDEA_KINDS = ["lines", "script", "caption", "reuse"] as const;
export type Idea = { id: string; kind: (typeof IDEA_KINDS)[number]; text: string; at: string };
export const IDEA_MAX = 100;
export const IDEA_LENGTH = 5000;

export async function getIdeas(db: Db): Promise<Idea[]> {
  return getSetting(db, "ideas");
}

/** Newest first. Keeping the same words again moves them to the top. */
export async function keepIdea(db: Db, input: { kind: string; text: string }, now = new Date()): Promise<Idea[]> {
  const text = String(input.text ?? "").trim();
  const kind = IDEA_KINDS.find((k) => k === input.kind);
  if (!kind || !text) throw new Error("Write something first, then keep it.");
  if (text.length > IDEA_LENGTH) throw new Error(`That's too long to keep here. Keep it under ${IDEA_LENGTH.toLocaleString("en-AU")} characters.`);
  const rest = (await getIdeas(db)).filter((i) => !(i.kind === kind && i.text === text));
  // Dropping the oldest silently would lose her words, so stop and say so.
  if (rest.length >= IDEA_MAX) throw new Error(`You've kept ${IDEA_MAX} already. Remove one you've used, then try again.`);
  const next = [{ id: crypto.randomUUID(), kind, text, at: now.toISOString() }, ...rest];
  await setSetting(db, "ideas", next);
  return next;
}

export async function dropIdea(db: Db, id: string): Promise<Idea[]> {
  const next = (await getIdeas(db)).filter((i) => i.id !== id);
  await setSetting(db, "ideas", next);
  return next;
}
