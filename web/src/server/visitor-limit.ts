import { LiveError } from "./errors.ts";

// An open hosted copy (OUR_TABLE_OPEN=1) has no passcode, so anyone can reach the routes that spend
// money: Claude (the dish and story), MoMA search and speech tokens. The spending ledger still stops
// all Claude calls at its cap; this keeps one visitor, or a script, from using the cap up. A pair's
// whole visit makes about twenty of these calls (symbols are asked for as people talk), and pairs at
// a venue share one address.

export const PER_VISITOR = 60; // paid requests per visitor per hour
export const PER_SITE = 240; // paid requests per hour from everyone together
const WINDOW_MS = 60 * 60 * 1000;

const seen = new Map<string, number[]>();
let everyone: number[] = [];

// The visitor's address. Render sits behind Cloudflare, which sets CF-Connecting-IP itself (a client
// can't supply it); X-Forwarded-For's first entry is the fallback.
export function visitorOf(request: Request) {
  return request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "unknown";
}

export function limitVisitor(request: Request, now = Date.now()) {
  const since = now - WINDOW_MS;
  everyone = everyone.filter((at) => at > since);
  if (everyone.length >= PER_SITE) throw new LiveError("The table is very busy right now. Try again in a little while.", 429);
  const visitor = visitorOf(request);
  const times = (seen.get(visitor) ?? []).filter((at) => at > since);
  if (times.length >= PER_VISITOR) throw new LiveError("You've used this table a lot in the last hour. Try again later.", 429);
  times.push(now); everyone.push(now);
  seen.set(visitor, times);
  // Forget visitors with nothing in the window, so the map can't grow without end.
  if (seen.size > 5000) for (const [key, list] of seen) if (!list.some((at) => at > since)) seen.delete(key);
}

export function resetVisitorLimits() { seen.clear(); everyone = []; }
