import { PlateStoreError, deletePlate, listPlates, savePlate, contributionId } from "../../../../server/plates.ts";
import { hostedLive, publicDemo } from "../../../../server/public-mode.ts";
import { requireLocalRequest } from "../../../../server/request-policy.ts";
import { LiveError } from "../../../../server/errors.ts";
import { removeKeepsakesFor } from "../../../../server/keepsakes.ts";
import { onlineStore } from "../../../../server/db.ts";
import { listPlatesOnline, savePlateOnline } from "../../../../server/online-store.ts";
import { checkSaveTicket } from "../../../../server/save-ticket.ts";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

function failure(error: unknown) {
  if (error instanceof PlateStoreError || error instanceof LiveError) return Response.json({ error: error.message }, { status: error.status, headers: noStore });
  console.error("Plates route failed:", error instanceof Error ? error.name : "unknown error", error instanceof Error && "code" in error ? error.code : "");
  // Online, an unexpected failure is almost always the database out of reach for a moment.
  if (hostedLive()) return Response.json({ error: "The table couldn't reach its kept plates just now. Try again in a minute." }, { status: 503, headers: noStore });
  return Response.json({ error: "Something went wrong on the local server." }, { status: 500, headers: noStore });
}

async function readBody(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") throw new PlateStoreError("Request body must use application/json.", 415);
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new PlateStoreError("Request body must be a JSON object.");
  return body as Record<string, unknown>;
}

// Earlier pairs at this table, newest first. Public fields only.
export async function GET(request: Request) {
  try {
    if (publicDemo()) throw new PlateStoreError("Saved plates are not available on the public demo.", 403);
    requireLocalRequest(request);
    // The online copy lists the plates kept in its database. Without one it keeps none, and the table
    // shows the fictional examples instead.
    if (onlineStore()) return Response.json({ plates: await listPlatesOnline() }, { headers: noStore });
    if (hostedLive()) return Response.json({ plates: [] }, { headers: noStore });
    return Response.json({ plates: listPlates() }, { headers: noStore });
  } catch (error) { return failure(error); }
}

// Saves only when both seats chose "Both of us agree" on screen.
export async function POST(request: Request) {
  try {
    if (publicDemo()) throw new PlateStoreError("Plates can't be saved on the public demo.", 403);
    if (hostedLive() && !onlineStore()) throw new PlateStoreError("This online copy doesn't keep plates.", 403);
    // Online, each save counts against the same per-visitor limits as the paid calls.
    requireLocalRequest(request);
    const body = await readBody(request);
    if (body.agreement !== "both_seats") throw new PlateStoreError("A plate is saved only when both seats agree.");
    if (onlineStore()) {
      // Only the dish this server composed can be saved, so no one can post their own to every visitor's screen.
      const plate = (body.plate && typeof body.plate === "object" ? body.plate : {}) as Record<string, unknown>;
      checkSaveTicket(body.saveTicket, plate, contributionId(body.contributionId));
      // The ticket covers what compose made. The listening lines, symbols and MoMA work come from other
      // calls and aren't covered, so the online copy doesn't keep them (the face-to-face table never
      // sends them). Only the name is the pair's own text, up to 40 characters.
      const kept = { ...plate, traces: [], motifs: [] };
      delete (kept as Record<string, unknown>).moma;
      return Response.json({ plate: await savePlateOnline(kept, body.contributionId) }, { status: 201, headers: noStore });
    }
    const plate = savePlate(body.plate, new Date(), contributionId(body.contributionId));
    return Response.json({ plate }, { status: 201, headers: noStore });
  } catch (error) { return failure(error); }
}

// Operator removal, from /operator on the table computer. Other devices never reach this handler:
// server.mjs refuses non-loopback sockets (npm run table), and dev and start listen on 127.0.0.1.
// The Host and Sec-Fetch-Site checks below only refuse pages in the table's own browser that reach
// the server under another name or from another site; a client can set both headers.
export async function DELETE(request: Request) {
  try {
    if (publicDemo() || hostedLive()) throw new PlateStoreError("Saved plates can only be removed from this computer.", 403);
    requireLocalRequest(request);
    const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
    const site = request.headers.get("sec-fetch-site");
    if (!["127.0.0.1", "localhost", "[::1]"].includes(host) || (site && site !== "same-origin" && site !== "none")) {
      throw new PlateStoreError("Saved plates can only be removed from this computer.", 403);
    }
    const body = await readBody(request);
    if (body.operator !== "remove-plate" || typeof body.id !== "string") throw new PlateStoreError("Removal needs the plate id and operator confirmation.");
    if (!deletePlate(body.id)) throw new PlateStoreError("That plate isn't on the table.", 404);
    removeKeepsakesFor(body.id);
    return Response.json({ removed: body.id }, { headers: noStore });
  } catch (error) { return failure(error); }
}
