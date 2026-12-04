import { LiveError } from "./errors.ts";
import { passcodeMatches } from "./passcode.ts";
import { hostedLive, openHosted } from "./public-mode.ts";
import { limitVisitor, type LimitBucket } from "./visitor-limit.ts";

// These are kiosk boundaries, not operator accounts. On the installation computer every live route
// is local-only. A hosted copy (OUR_TABLE_HOSTED=1) is reachable on its web address instead, but only
// with the shared passcode, which the proxy also checks before any page loads.
//
// The Host check in requireLocalRequest is not what keeps other devices out: a client can send any
// Host header. `npm run table` (server.mjs) refuses non-loopback sockets before Next sees them, and
// `npm run dev` and `npm start` listen on 127.0.0.1 only. The Host check stops a web page open in
// the table's own browser from reaching the API under another name (DNS rebinding).

// The address the browser used. Behind a web host's proxy the app itself sees plain http, so the
// forwarded protocol is trusted only in hosted mode.
function requestOrigin(request: Request) {
  const target = new URL(request.url);
  const host = request.headers.get("host");
  // Assigning URL.host without a port keeps the old one, so copy hostname and port separately.
  if (host) {
    const given = new URL(`http://${host}`);
    target.hostname = given.hostname;
    target.port = given.port;
  }
  if (hostedLive()) {
    const proto = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
    if (proto === "https" || proto === "http") target.protocol = `${proto}:`;
  }
  return target;
}

// The site's own origin as the browser sees it (for links the table hands out, such as a keepsake's).
export function siteOrigin(request: Request) {
  return requestOrigin(request).origin;
}

export function requireSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new LiveError("This action must come from this table.", 403);
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== requestOrigin(request).origin) throw new LiveError("This action must come from this table.", 403);
}

export function requireLocalRequest(request: Request, bucket: LimitBucket = "paid") {
  requireSameOrigin(request);
  if (openHosted()) {
    // No passcode: reading is free, and anything else (each one may spend) counts against the limits.
    if (request.method !== "GET") limitVisitor(request, Date.now(), bucket);
    return;
  }
  if (hostedLive()) {
    const passcode = process.env.OUR_TABLE_PASSCODE;
    if (!passcode?.trim()) throw new LiveError("This hosted copy needs OUR_TABLE_PASSCODE set before live mode can run.", 503);
    if (!passcodeMatches(request.headers.get("authorization"), passcode)) throw new LiveError("This table needs its passcode.", 401);
    return;
  }
  const url = requestOrigin(request);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    throw new LiveError("This action is available only on the local table.", 403);
  }
}

// Public demo (OUR_TABLE_PUBLIC_DEMO=1): the one open route, MoMA search, spends the organizer's
// MOMA_API_TOKEN, and its same-origin check doesn't stop a script. It needs the passcode, or is off.
export function requirePublicPasscode(request: Request) {
  const passcode = process.env.OUR_TABLE_PASSCODE;
  if (!passcode?.trim()) throw new LiveError("MoMA search is off on the public demo.", 403);
  if (!passcodeMatches(request.headers.get("authorization"), passcode)) throw new LiveError("This preview needs its passcode.", 401);
}
