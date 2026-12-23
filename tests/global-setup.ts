import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    dbSnapshot: string;
  }
}

/**
 * Creating a database and applying every migration takes several seconds, so it's done once per run.
 * Each test then starts from its own private in-memory copy of this empty, migrated database.
 */
export default async function setup(project: TestProject) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sbf-test-snapshot-"));
  const file = path.join(dir, "empty.tar");
  const client = new PGlite();
  await migrate(drizzle(client), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  fs.writeFileSync(file, Buffer.from(await (await client.dumpDataDir("none")).arrayBuffer()));
  await client.close();
  project.provide("dbSnapshot", file);
  return () => fs.rmSync(dir, { recursive: true, force: true });
}
