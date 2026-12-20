import fs from "node:fs";
import path from "node:path";

/**
 * Protection for the embedded local database (PGlite). It runs inside the server process, so:
 * - Only one process may open a data folder at a time. A second one (a second dev server, a build
 *   running alongside, or a restart before the old process has exited) can damage the log, so it
 *   is refused with a clear message instead. A lock left by a process that has since exited is stale.
 * - On Ctrl+C or a normal stop the database is closed cleanly, so its log is complete.
 */

export class LocalDbLockedError extends Error {}

const lockPath = (dir: string) => `${path.resolve(dir)}.lock`;

function alive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // EPERM: the process exists but belongs to someone else.
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/** Take the data folder's lock for this process, or throw if another live process holds it. */
export function acquireLock(dir: string, pid = process.pid): void {
  const file = lockPath(dir);
  try {
    const held = Number(fs.readFileSync(file, "utf8").trim());
    if (held && held !== pid && alive(held)) {
      throw new LocalDbLockedError(
        `The local database (${path.resolve(dir)}) is already open in another process (pid ${held}). ` +
          "Only one studio can use it at a time: stop the other dev server or build first, then start again.",
      );
    }
  } catch (e) {
    if (e instanceof LocalDbLockedError) throw e;
    // No lock file yet, or unreadable: take it.
  }
  fs.writeFileSync(file, String(pid));
}

export function releaseLock(dir: string, pid = process.pid): void {
  const file = lockPath(dir);
  try {
    if (Number(fs.readFileSync(file, "utf8").trim()) === pid) fs.rmSync(file, { force: true });
  } catch {
    // Already gone.
  }
}

/** Close the database cleanly when the process is asked to stop. Registered once per process. */
export function closeOnExit(dir: string, close: () => Promise<void>): void {
  const g = globalThis as unknown as { __sbfCloseHooked?: boolean };
  if (g.__sbfCloseHooked) return;
  g.__sbfCloseHooked = true;
  let closing = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (closing) return;
    closing = true;
    const done = () => {
      releaseLock(dir);
      // Hand the signal back so the process exits as it would have.
      process.kill(process.pid, signal);
    };
    const timer = setTimeout(done, 5000);
    close()
      .catch((e) => console.error("[sbf] could not close the local database cleanly:", e))
      .finally(() => {
        clearTimeout(timer);
        done();
      });
  };
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"] as NodeJS.Signals[]) {
    try {
      process.once(s, () => shutdown(s));
    } catch {
      // Signal not supported on this platform.
    }
  }
  process.once("exit", () => releaseLock(dir));
}

/** A readable explanation when the local database won't open, instead of a bare "Aborted()". */
export function explainOpenFailure(dir: string, e: unknown): Error {
  const raw = e instanceof Error ? `${e.message} ${String((e as { cause?: unknown }).cause ?? "")}` : String(e);
  if (!/Aborted|PANIC|checkpoint/i.test(raw)) return e instanceof Error ? e : new Error(raw);
  const backups = path.join(path.dirname(path.resolve(dir)), "backups");
  return new Error(
    `The local database at ${path.resolve(dir)} could not open. Its log is probably damaged after an abrupt stop. ` +
      `Don't delete anything. Backups are in ${backups}, and README → "Repairing the local database" explains how to repair it. (${raw.trim().slice(0, 200)})`,
    { cause: e },
  );
}
