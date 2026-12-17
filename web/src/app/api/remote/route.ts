import { greetRemote, readRemote, sendRemote } from "../../../server/remote.ts";
import { requireSameOrigin } from "../../../server/request-policy.ts";
import { LiveError } from "../../../server/errors.ts";

// The phone remote (server/remote.ts). Same-origin only; spends nothing, so it doesn't count against
// the per-visitor limits for paid calls.
export const dynamic = "force-dynamic";
const noStore = { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" };
const fail = (error: unknown) => Response.json({ error: error instanceof LiveError ? error.message : "Remote unavailable." }, { status: error instanceof LiveError ? error.status : 400, headers: noStore });

export async function GET(request: Request) {
  try {
    requireSameOrigin(request);
    const url = new URL(request.url);
    const state = readRemote(url.searchParams.get("room"), url.searchParams.get("after") ?? undefined);
    if (!state) throw new LiveError("That room code isn't valid.", 400);
    return Response.json(state, { headers: noStore });
  } catch (error) { return fail(error); }
}

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    const body = await request.json().catch(() => null) as { room?: unknown; cmd?: unknown } | null;
    if (body?.cmd === "hello") {
      if (!greetRemote(body.room)) throw new LiveError("That screen isn't open. Scan the code on the screen again.", 404);
      return Response.json({ ok: true }, { headers: noStore });
    }
    const seq = sendRemote(body?.room, body?.cmd);
    if (seq === null) throw new LiveError("That screen isn't open. Scan the code on the screen again.", 404);
    return Response.json({ seq }, { headers: noStore });
  } catch (error) { return fail(error); }
}
