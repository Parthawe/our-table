import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { passcodeMatches } from "./server/passcode";
import { publicPageDestination } from "./server/public-mode";

// Passcode gate for a hosted link. Set OUR_TABLE_PASSCODE on the host and every
// request needs it through the browser's sign-in prompt (any user name).
// With the variable unset (local use), nothing changes.
export function proxy(request: NextRequest) {
  const passcode = process.env.OUR_TABLE_PASSCODE;
  if (passcode && !passcodeMatches(request.headers.get("authorization"), passcode)) return new NextResponse("This preview of Our Table is private. Ask Parth or Alfonssette for the passcode.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Our Table preview", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow", "cache-control": "no-store" },
  });
  // Unlike next.config redirects, this also observes the runtime flag when a
  // previously built app is started in public mode.
  const destination = publicPageDestination(request.nextUrl.pathname);
  const response = destination ? NextResponse.redirect(new URL(destination, request.url)) : NextResponse.next();
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store");
  return response;
}
