import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { cacheControlFor } from "./server/cache-policy";
import { passcodeMatches } from "./server/passcode";
import { hostedLive, openHosted, publicPageDestination } from "./server/public-mode";

// Passcode gate for a hosted link. Set OUR_TABLE_PASSCODE on the host and every
// request needs it through the browser's sign-in prompt (any user name).
// With the variable unset (local use), nothing changes. OUR_TABLE_OPEN=1 makes a hosted copy public.
// The one path open without the passcode: which commit is deployed (see app/api/version).
const OPEN_PATHS = new Set(["/api/version"]);

export function proxy(request: NextRequest) {
  if (OPEN_PATHS.has(request.nextUrl.pathname)) return NextResponse.next();
  // An open copy (OUR_TABLE_OPEN=1) is public: no passcode, and the API routes limit each visitor.
  const passcode = openHosted() ? undefined : process.env.OUR_TABLE_PASSCODE;
  // Otherwise a hosted live copy spends the Claude allowance, so it never runs without a passcode.
  if (hostedLive() && !openHosted() && !passcode?.trim()) return new NextResponse("This copy of Said Over Dinner isn't ready: its passcode hasn't been set.", {
    status: 503, headers: { "X-Robots-Tag": "noindex, nofollow", "cache-control": "no-store" },
  });
  if (passcode && !passcodeMatches(request.headers.get("authorization"), passcode)) return new NextResponse("This preview of Said Over Dinner is private. Ask Parth or Alfonssette for the passcode.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Said Over Dinner preview", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow", "cache-control": "no-store" },
  });
  // Unlike next.config redirects, this also observes the runtime flag when a
  // previously built app is started in public mode.
  const destination = publicPageDestination(request.nextUrl.pathname);
  const response = destination ? NextResponse.redirect(new URL(destination, request.url)) : NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  // no-store for pages and API routes; the drawings, fonts and hashed build files are cached.
  // A redirect is never cached. See server/cache-policy.ts.
  response.headers.set("Cache-Control", destination ? "no-store" : cacheControlFor(request.nextUrl.pathname, {
    gated: Boolean(passcode), dev: process.env.NODE_ENV === "development",
  }));
  return response;
}
