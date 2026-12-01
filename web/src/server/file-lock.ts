import { closeSync, mkdirSync, openSync, statSync, unlinkSync } from "node:fs";
import path from "node:path";

// A lock file beside a JSON store, so two servers started from the same web/ folder (for example
// `npm run dev` and `npm run table`) can't interleave their read-modify-write cycles.
// The work inside is synchronous, so the lock is held only for the read and write themselves.

type Options = {
  busy: () => Error;
  // How long to retry a held lock before giving up. 0 fails at once (the ledgers do, so an
  // unexpected lock is looked at rather than waited out).
  waitMs?: number;
  // A lock older than this is left over from a crash and is removed. Unset keeps it until checked.
  staleMs?: number;
};

const pause = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function withFileLock<T>(lock: string, work: () => T, { busy, waitMs = 0, staleMs }: Options): T {
  mkdirSync(path.dirname(lock), { recursive: true });
  const deadline = Date.now() + waitMs;
  let descriptor: number | undefined;
  while (descriptor === undefined) {
    try { descriptor = openSync(lock, "wx", 0o600); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (staleMs !== undefined) {
        try { if (Date.now() - statSync(lock).mtimeMs > staleMs) { unlinkSync(lock); continue; } } catch { continue; }
      }
      if (Date.now() >= deadline) throw busy();
      pause(10);
    }
  }
  try { return work(); }
  finally { closeSync(descriptor); unlinkSync(lock); }
}

// Serializes changes within this process (queued promises) and across processes (the lock file).
export function serialized(lockFile: () => string, options: Options) {
  let queue: Promise<unknown> = Promise.resolve();
  return function locked<T>(work: () => T): Promise<T> {
    const run = () => withFileLock(lockFile(), work, options);
    const next = queue.then(run, run);
    queue = next.catch(() => undefined);
    return next;
  };
}
