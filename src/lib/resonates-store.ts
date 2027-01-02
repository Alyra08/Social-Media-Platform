import type { Db } from "@/db/client";
import { type Entry, NUMBERS, SHAPES, SUBJECTS } from "./resonates";
import { getSetting, setSetting } from "./system";

export const ENTRIES_MAX = 1000;
export type NewEntry = { mine: boolean; title: string; link?: string; subject: string; shape: string; note?: string; date?: string; numbers?: Record<string, unknown> };

export const getEntries = (db: Db): Promise<Entry[]> => getSetting(db, "results");

const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

export async function saveEntry(db: Db, input: NewEntry, now = new Date()): Promise<Entry[]> {
  const title = text(input.title, 300);
  if (!title) throw new Error("Add the first line, or what the post says.");
  const link = text(input.link, 500);
  if (link && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(link)) throw new Error("That link doesn't look right. Copy it from the post again.");
  if (!SUBJECTS.some((s) => s.id === input.subject)) throw new Error("Choose what it's about.");
  if (!SHAPES.some((s) => s.id === input.shape)) throw new Error("Choose what kind of post it is.");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Brisbane" }).format(now);
  const date = text(input.date, 10) || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || date > today) throw new Error("Choose the day it was posted.");
  const numbers: Entry["numbers"] = {};
  for (const { id, name } of NUMBERS) {
    const raw = input.numbers?.[id];
    if (raw === undefined || raw === null || raw === "") continue;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 1e10) throw new Error(`${name} needs a whole number, or leave it empty.`);
    numbers[id] = n;
  }
  const all = await getEntries(db);
  if (all.length >= ENTRIES_MAX) throw new Error("The record is full. Remove some older ones first.");
  const next = [{ id: crypto.randomUUID(), mine: !!input.mine, title, link, subject: input.subject, shape: input.shape, note: text(input.note, 500), numbers, date }, ...all];
  await setSetting(db, "results", next);
  return next;
}

export async function dropEntry(db: Db, id: string): Promise<Entry[]> {
  const next = (await getEntries(db)).filter((e) => e.id !== id);
  await setSetting(db, "results", next);
  return next;
}
