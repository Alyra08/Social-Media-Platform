"use server";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { getDb } from "@/db";
import { requireUser } from "@/lib/auth";
import { audit } from "@/lib/system";
import { findTaste, keepTasteRule, type TasteRule } from "@/lib/taste-test";

const problem = (e: unknown) => {
  if (e && typeof e === "object" && "digest" in e) throw e;
  return { error: e instanceof ZodError ? e.issues[0].message : e instanceof Error ? e.message : String(e) };
};

/** Compares the two sets once. Nothing is saved until the owner keeps a rule. */
export async function findTasteAction(input: { love: string[]; not: string[] }): Promise<{ rules: TasteRule[] } | { error: string }> {
  try {
    await requireUser("owner");
    return { rules: await findTaste(await getDb(), input) };
  } catch (e) {
    return problem(e);
  }
}

export async function keepTasteRuleAction(area: string, rule: string): Promise<{ ok: true } | { error: string }> {
  try {
    const user = await requireUser("owner");
    const db = await getDb();
    await keepTasteRule(db, area, rule);
    await audit(db, user, "taste.keep", "settings", null, String(rule).slice(0, 200));
    revalidatePath("/intelligence");
    return { ok: true };
  } catch (e) {
    return problem(e);
  }
}
