import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { afterEach, inject } from "vitest";
import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import { users } from "@/db/schema";
import { hashPassword } from "@/lib/crypto";
import type { Actor } from "@/lib/system";

let snapshot: Blob | undefined;
const open: PGlite[] = [];

// Each in-memory database holds a lot of memory, so close it as soon as its test ends.
afterEach(async () => {
  for (const c of open.splice(0)) await c.close();
});

/** A private, empty, fully migrated in-memory database (copied from tests/global-setup.ts). */
export async function testDb(): Promise<{ db: Db; owner: Actor; editor: Actor }> {
  snapshot ??= new Blob([new Uint8Array(fs.readFileSync(inject("dbSnapshot")))]);
  const client = new PGlite({ loadDataDir: snapshot });
  open.push(client);
  const db: Db = drizzle(client, { schema });
  const [o] = await db.insert(users).values({ email: "owner@test.local", name: "Owner", role: "owner", passwordHash: hashPassword("x") }).returning();
  const [e] = await db.insert(users).values({ email: "editor@test.local", name: "Editor", role: "editor", passwordHash: hashPassword("x") }).returning();
  return { db, owner: { id: o.id, email: o.email, role: "owner" }, editor: { id: e.id, email: e.email, role: "editor" } };
}
