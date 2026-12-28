import type { Db } from "@/db/client";
import type { AdTrial } from "./widen-plan";
import { getSetting, setSetting } from "./system";
import { READY, TRIALS_MAX } from "./widen-plan";

/** Widen the circle: what the owner has ticked, and the ads she has tried. Nothing here can spend money. */
export async function tickReady(db: Db, id: string, on: boolean): Promise<void> {
  if (!READY.some((r) => r.id === id)) throw new Error("That one isn't on the list.");
  const now = (await getSetting(db, "adReady")).filter((x) => x !== id);
  await setSetting(db, "adReady", on ? [...now, id] : now);
}

const count = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9 ? v : null);

export async function addTrial(db: Db, input: { name: string; spent: number; reached: number; follows: number; kept: number }): Promise<void> {
  const name = String(input.name ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  if (!name) throw new Error("Write which post it was.");
  const spent = Number(input.spent);
  if (!Number.isFinite(spent) || spent <= 0 || spent > 100_000) throw new Error("Write what you spent, in dollars.");
  const [reached, follows, kept] = [count(input.reached), count(input.follows), count(input.kept)];
  if (!reached || follows === null || kept === null) throw new Error("Add how many people it reached, then new followers, then shares and saves. Whole numbers only.");
  const all = await getSetting(db, "adTrials");
  if (all.length >= TRIALS_MAX) throw new Error(`That's ${TRIALS_MAX} already. Take an old one off first.`);
  const trial: AdTrial = { id: crypto.randomUUID(), name, spent: Math.round(spent * 100) / 100, reached, follows, kept };
  await setSetting(db, "adTrials", [trial, ...all]);
}

export async function dropTrial(db: Db, id: string): Promise<void> {
  await setSetting(db, "adTrials", (await getSetting(db, "adTrials")).filter((t) => t.id !== id));
}
