import { LiveError } from "./errors.ts";
import { createHash } from "node:crypto";
import { requireLocalRequest, requirePublicPasscode, requireSameOrigin } from "./request-policy.ts";
import type { LimitBucket } from "./visitor-limit.ts";
import { hostedLive } from "./public-mode.ts";

const MAX_BODY_BYTES = 7 * 1024 * 1024;

// Route handler wrapper: JSON in, JSON out, no story text in logs.
export async function handle(request: Request, work: (body: Record<string, unknown>) => Promise<unknown>, options: { publicRead?: boolean; bucket?: LimitBucket } = {}) {
  try {
    requireSameOrigin(request);
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      throw new LiveError("Request body must use application/json.", 415);
    }
    // Bodies here are small (the largest is a dish picture); anything bigger is refused unread.
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) throw new LiveError("Request body is too large.", 413);
    const body = await request.json().catch(() => { throw new LiveError("Request body must be JSON.", 400); });
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new LiveError("Request body must be an object.", 400);
    // Counted against the visitor limits only once the body is valid, so junk requests can't use them up.
    if (options.publicRead) requirePublicPasscode(request); else requireLocalRequest(request, options.bucket);
    return Response.json(await work(body as Record<string, unknown>), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof LiveError) return Response.json({ error: error.message }, { status: error.status, headers: { "cache-control": "no-store" } });
    console.error("Live route failed:", error instanceof Error ? error.name : "unknown error");
    return Response.json({ error: hostedLive() ? "Something went wrong at the table. Try again in a minute." : "Something went wrong on the local server." }, { status: 500, headers: { "cache-control": "no-store" } });
  }
}

// One paid call per request id. A double click or retry reuses the first promise.
const inflight = new Map<string, { promise: Promise<unknown>; fingerprint: string; pending: boolean }>();
export function once<T>(key: unknown, work: () => Promise<T>, identity: { scope: string; input: unknown } = { scope: "default", input: null }): Promise<T> {
  if (typeof key !== "string" || !/^[a-z0-9-]{8,80}$/.test(key)) throw new LiveError("Missing request id.", 400);
  const cacheKey = `${identity.scope}:${key}`;
  const fingerprint = createHash("sha256").update(JSON.stringify(identity.input)).digest("hex");
  const existing = inflight.get(cacheKey);
  if (existing) {
    if (existing.fingerprint !== fingerprint) throw new LiveError("This request id was already used for different input.", 409);
    return existing.promise as Promise<T>;
  }
  if (inflight.size >= 200) {
    const completed = [...inflight].find(([, item]) => !item.pending);
    if (!completed) throw new LiveError("The table has too many requests in progress. Wait before trying again.", 429);
    inflight.delete(completed[0]);
  }
  const promise = Promise.resolve().then(work);
  const entry = { promise, fingerprint, pending: true };
  inflight.set(cacheKey, entry);
  // Failures may be retried deliberately. Only forget this promise, never a newer one under the same id.
  promise.then(() => { entry.pending = false; }, () => { if (inflight.get(cacheKey) === entry) inflight.delete(cacheKey); });
  return promise;
}
