import { LiveError } from "./errors.ts";

// An open hosted copy (OUR_TABLE_OPEN=1) has no passcode, so anyone can reach the routes that spend
// money: Claude (the dish and story), MoMA search and speech tokens. The spending ledger still stops
// all Claude calls at its cap; this keeps one visitor, or a script, from using the cap up. A pair's
// whole visit makes about twenty of these calls (symbols are asked for as people talk), and pairs at
// a venue share one address.

// Guests on a venue's Wi-Fi share one address, so the per-visitor cap is half the site's. Each can be
// changed on the host without a code change: OUR_TABLE_LIMIT_VISITOR, OUR_TABLE_LIMIT_SITE,
// OUR_TABLE_LIMIT_CAPTIONS_VISITOR and OUR_TABLE_LIMIT_CAPTIONS_SITE (requests per hour).
function fromEnv(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}
export const PER_VISITOR = fromEnv("OUR_TABLE_LIMIT_VISITOR", 120); // paid requests per visitor per hour
export const PER_SITE = fromEnv("OUR_TABLE_LIMIT_SITE", 240); // paid requests per hour from everyone together
// Live captions make one small call per finished phrase, so a conversation makes far more of them
// than of anything else. They count in their own bucket, so they can't use up the dish's allowance.
export const CAPTIONS_PER_VISITOR = fromEnv("OUR_TABLE_LIMIT_CAPTIONS_VISITOR", 480);
export const CAPTIONS_PER_SITE = fromEnv("OUR_TABLE_LIMIT_CAPTIONS_SITE", 960);
const WINDOW_MS = 60 * 60 * 1000;

export type LimitBucket = "paid" | "captions";
const caps: Record<LimitBucket, { visitor: number; site: number }> = {
  paid: { visitor: PER_VISITOR, site: PER_SITE },
  captions: { visitor: CAPTIONS_PER_VISITOR, site: CAPTIONS_PER_SITE },
};
const buckets: Record<LimitBucket, { seen: Map<string, number[]>; everyone: number[] }> = {
  paid: { seen: new Map(), everyone: [] },
  captions: { seen: new Map(), everyone: [] },
};

// The visitor's address. Render sits behind Cloudflare, which sets CF-Connecting-IP itself (a client
// can't supply it); X-Forwarded-For's first entry is the fallback.
export function visitorOf(request: Request) {
  return request.headers.get("cf-connecting-ip")?.trim()
    || request.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "unknown";
}

export function limitVisitor(request: Request, now = Date.now(), bucket: LimitBucket = "paid") {
  const since = now - WINDOW_MS;
  const { seen } = buckets[bucket];
  const cap = caps[bucket];
  const everyone = buckets[bucket].everyone = buckets[bucket].everyone.filter((at) => at > since);
  if (everyone.length >= cap.site) throw new LiveError("The table is very busy right now. Try again in a little while.", 429);
  const visitor = visitorOf(request);
  const times = (seen.get(visitor) ?? []).filter((at) => at > since);
  if (times.length >= cap.visitor) throw new LiveError("You've used this table a lot in the last hour. Try again later.", 429);
  times.push(now); everyone.push(now);
  seen.set(visitor, times);
  // Forget visitors with nothing in the window, so the map can't grow without end.
  if (seen.size > 5000) for (const [key, list] of seen) if (!list.some((at) => at > since)) seen.delete(key);
}

export function resetVisitorLimits() { for (const item of Object.values(buckets)) { item.seen.clear(); item.everyone = []; } }
