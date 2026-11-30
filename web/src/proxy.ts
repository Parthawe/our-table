import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { passcodeMatches } from "./server/passcode";

// Passcode gate for a hosted link. Set OUR_TABLE_PASSCODE on the host and every
// request needs it through the browser's sign-in prompt (any user name).
// With the variable unset (local use), nothing changes.
export function proxy(request: NextRequest) {
  const passcode = process.env.OUR_TABLE_PASSCODE;
  if (!passcode) return NextResponse.next();
  if (passcodeMatches(request.headers.get("authorization"), passcode)) {
    const response = NextResponse.next();
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }
  return new NextResponse("This preview of Our Table is private. Ask Parth or Alfonssette for the passcode.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Our Table preview", charset="UTF-8"', "X-Robots-Tag": "noindex, nofollow", "cache-control": "no-store" },
  });
}
