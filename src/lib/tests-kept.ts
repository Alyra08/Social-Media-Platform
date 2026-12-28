import type { Db } from "@/db/client";
import { type Result, type Test, WAYS } from "./again";
import { getSetting, setSetting } from "./system";

/** Openings the owner is trying, newest first. Nothing here posts anything: she posts it, and types in the numbers. */
export const TESTS_MAX = 60;

export const getTests = (db: Db): Promise<Test[]> => getSetting(db, "tests");

export async function startTest(db: Db, input: { post: string; way: string; line: string }, now = new Date()): Promise<Test[]> {
  const post = String(input.post ?? "").trim().slice(0, 300);
  const line = String(input.line ?? "").trim().slice(0, 300);
  if (!post) throw new Error("Choose the post first.");
  if (!line) throw new Error("Write the opening first.");
  if (/\[[^\]]+\]/.test(line)) throw new Error("Fill in the part in brackets first.");
  if (!WAYS.some((w) => w.id === input.way)) throw new Error("Choose which woman it's for.");
  const all = await getTests(db);
  if (all.length >= TESTS_MAX) throw new Error(`You're keeping ${TESTS_MAX} already. Remove one you've finished with, then try again.`);
  const next = [{ id: crypto.randomUUID(), post, way: input.way, line, postedAt: now.toISOString() }, ...all];
  await setSetting(db, "tests", next);
  return next;
}

const whole = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9 ? v : null);

export async function saveResult(db: Db, id: string, r: Result): Promise<Test[]> {
  const [reach, shares, saves] = [whole(r?.reach), whole(r?.shares), whole(r?.saves)];
  if (reach === null || shares === null || saves === null || reach === 0) throw new Error("Add how many people it reached, then shares and saves. Whole numbers only.");
  const all = await getTests(db);
  if (!all.some((t) => t.id === id)) throw new Error("That one has been removed. Refresh the page.");
  const next = all.map((t) => (t.id === id ? { ...t, result: { reach, shares, saves } } : t));
  await setSetting(db, "tests", next);
  return next;
}

export async function dropTest(db: Db, id: string): Promise<Test[]> {
  const next = (await getTests(db)).filter((t) => t.id !== id);
  await setSetting(db, "tests", next);
  return next;
}
