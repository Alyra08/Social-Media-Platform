import { and, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { assets } from "@/db/schema";
import { SBF_BRAND_BRIEF } from "./brief";

/**
 * The brand brief every AI prompt is written against: the source-of-truth copy in the Brand Library,
 * so the owner's edits there take effect on the next draft. Falls back to the brief in the code if the
 * Library copy is missing or has been emptied by mistake.
 */
export async function brandBrief(db: Db): Promise<string> {
  const row = await db.query.assets.findFirst({
    where: and(eq(assets.kind, "guideline"), eq(assets.isSourceOfTruth, true)),
    columns: { content: true },
  });
  const text = row?.content?.trim() ?? "";
  return text.length >= 200 ? text : SBF_BRAND_BRIEF;
}
