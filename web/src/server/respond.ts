import { LiveError } from "./errors.ts";

// Route handler wrapper: JSON in, JSON out, no story text in logs.
export async function handle(request: Request, work: (body: Record<string, unknown>) => Promise<unknown>) {
  try {
    const body = await request.json().catch(() => { throw new LiveError("Request body must be JSON.", 400); });
    if (!body || typeof body !== "object") throw new LiveError("Request body must be an object.", 400);
    return Response.json(await work(body as Record<string, unknown>), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof LiveError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Live route failed:", error instanceof Error ? error.name : "unknown error");
    return Response.json({ error: "Something went wrong on the local server." }, { status: 500 });
  }
}

// One paid call per request id. A double click or retry reuses the first promise.
const inflight = new Map<string, Promise<unknown>>();
export function once<T>(key: unknown, work: () => Promise<T>): Promise<T> {
  if (typeof key !== "string" || !/^[a-z0-9-]{8,80}$/.test(key)) throw new LiveError("Missing request id.", 400);
  const existing = inflight.get(key);
  if (existing) return existing as Promise<T>;
  const promise = work();
  inflight.set(key, promise);
  // Failures may be retried deliberately. Only forget this promise, never a newer one under the same id.
  promise.catch(() => { if (inflight.get(key) === promise) inflight.delete(key); });
  if (inflight.size > 200) inflight.delete(inflight.keys().next().value!);
  return promise;
}
