import { and, eq, ne } from "drizzle-orm";
import type { Db } from "@/db/client";
import { assets, users } from "@/db/schema";
import { hashPassword } from "./crypto";
import { SBF_BRAND_BRIEF } from "./brand/brief";
import { colours } from "./brand/tokens";

const seeding = new WeakMap<object, Promise<void>>();

/**
 * Idempotent first-run setup: owner account + brand brief as the source of truth.
 * Pages opened at the same moment share one run, so they can't both create the owner or the brief.
 */
export function ensureSeed(db: Db): Promise<void> {
  const running = seeding.get(db);
  if (running) return running;
  const run = seed(db).finally(() => seeding.delete(db));
  seeding.set(db, run);
  return run;
}

async function seed(db: Db) {
  const email = (process.env.SBF_OWNER_EMAIL ?? "").toLowerCase().trim();
  const password = process.env.SBF_OWNER_PASSWORD;
  if (email && password) {
    const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
    if (!existing) await db.insert(users).values({ email, name: process.env.SBF_OWNER_NAME ?? "SBF owner", role: "owner", passwordHash: hashPassword(password) }).onConflictDoNothing();
  }
  const brief = await db.query.assets.findFirst({ where: eq(assets.kind, "guideline") });
  // Never edited in the Brand Library (still version 1): keep the stored copy in step with the brief in the code.
  if (brief && brief.version === 1 && brief.isSourceOfTruth && brief.content !== SBF_BRAND_BRIEF) {
    await db.update(assets).set({ content: SBF_BRAND_BRIEF }).where(eq(assets.id, brief.id));
  }
  // Same for the colour list: refresh it while it is still the seeded version.
  const palette = Object.entries(colours).map(([k, v]) => `${k}: ${v}`).join("\n");
  await db.update(assets).set({ content: palette }).where(and(eq(assets.kind, "colour"), eq(assets.name, "Brand colours"), eq(assets.isSourceOfTruth, true), eq(assets.version, 1), ne(assets.content, palette)));
  if (!brief) {
    await db.insert(assets).values([
      { kind: "guideline", name: "SBF brand brief (voice, colour, type, design)", content: SBF_BRAND_BRIEF, isSourceOfTruth: true, tags: ["source of truth", "voice", "colour", "typography"] },
      {
        kind: "colour",
        name: "Brand colours",
        content: palette,
        isSourceOfTruth: true,
        tags: ["colour"],
      },
      { kind: "font", name: "Brolia (labels and navigation)", path: null, content: "BroliaRegular.otf is bundled with the app. Add BroliaLigature.otf and Silk Serif ExtraLight licence files here.", tags: ["typography"] },
    ]);
  }
}
