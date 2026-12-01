import { LiveError } from "./errors.ts";

// These are local-kiosk boundaries, not operator authentication. Hosted demos
// must also disable private routes, regardless of their passcode setting.
export function requireSameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    throw new LiveError("This action must come from this table.", 403);
  }
  const origin = request.headers.get("origin");
  const target = new URL(request.url);
  const host = request.headers.get("host");
  if (host) target.host = host;
  if (origin && origin !== target.origin) throw new LiveError("This action must come from this table.", 403);
}

export function requireLocalRequest(request: Request) {
  requireSameOrigin(request);
  const url = new URL(request.url);
  const host = request.headers.get("host");
  if (host) url.host = host;
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)) {
    throw new LiveError("This action is available only on the local table.", 403);
  }
}
