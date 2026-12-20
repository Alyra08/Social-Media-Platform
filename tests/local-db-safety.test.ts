import { describe, it, expect, afterEach } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { acquireLock, explainOpenFailure, LocalDbLockedError, releaseLock } from "@/db/local-guard";
import { createDb } from "@/db/client";
import { backupLocalDatabase } from "@/lib/maintenance";

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "sbf-db-"));
const dirs: string[] = [];
afterEach(() => {
  delete process.env.PGLITE_DIR;
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

describe("local database lock", () => {
  it("refuses a data folder another live process holds, and takes over a stale lock", () => {
    const base = tmp();
    dirs.push(base);
    const dir = path.join(base, "pg");
    // Another live process (this test runner's parent) holds it.
    fs.writeFileSync(`${dir}.lock`, String(process.ppid));
    expect(() => acquireLock(dir)).toThrow(LocalDbLockedError);
    expect(() => acquireLock(dir)).toThrow(/already open in another process/);
    // A process that has exited: the lock is stale.
    fs.writeFileSync(`${dir}.lock`, "999999");
    expect(() => acquireLock(dir)).not.toThrow();
    expect(fs.readFileSync(`${dir}.lock`, "utf8")).toBe(String(process.pid));
    // The same process can take it again (Next.js reloads), and releasing removes it.
    expect(() => acquireLock(dir)).not.toThrow();
    releaseLock(dir);
    expect(fs.existsSync(`${dir}.lock`)).toBe(false);
  });

  it("explains a damaged database instead of a bare Aborted()", () => {
    const e = explainOpenFailure("/data/sbf/pg", new Error("Failed query", { cause: new Error("RuntimeError: Aborted()") }));
    expect(e.message).toMatch(/could not open/);
    expect(e.message).toMatch(/Don't delete anything/);
    expect(e.message).toMatch(/backups/);
    const other = new Error("something else");
    expect(explainOpenFailure("/x", other)).toBe(other);
  });
});

describe("start-up backup", () => {
  it("backs up on start at most every 12 hours, alongside the nightly one", async () => {
    const base = tmp();
    dirs.push(base);
    const dir = path.join(base, "pg");
    process.env.PGLITE_DIR = dir;
    const db = await createDb({ dataDir: dir, migrationsFolder: path.join(process.cwd(), "drizzle") });
    const first = await backupLocalDatabase(db, { reason: "start" });
    expect(first).toMatch(/sbf-db-\d{4}-\d{2}-\d{2}-\d{4}-start\.tar\.gz$/);
    expect(fs.statSync(first!).size).toBeGreaterThan(1000);
    expect(await backupLocalDatabase(db, { reason: "start" })).toBeNull(); // too soon
    const nightly = await backupLocalDatabase(db);
    expect(nightly).toMatch(/sbf-db-\d{4}-\d{2}-\d{2}\.tar\.gz$/);
    expect(fs.readdirSync(path.join(base, "backups")).some((f) => f.endsWith(".part"))).toBe(false);
    await (db as unknown as { $client: { close: () => Promise<void> } }).$client.close();
    releaseLock(dir);
  }, 240_000);
});
