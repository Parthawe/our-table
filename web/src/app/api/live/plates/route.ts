import { PlateStoreError, deletePlate, listPlates, savePlate } from "../../../../server/plates";
import { publicDemo } from "../../../../server/public-mode";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

function failure(error: unknown) {
  if (error instanceof PlateStoreError) return Response.json({ error: error.message }, { status: error.status, headers: noStore });
  console.error("Plates route failed:", error instanceof Error ? error.name : "unknown error");
  return Response.json({ error: "Something went wrong on the local server." }, { status: 500, headers: noStore });
}

async function readBody(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new PlateStoreError("Request body must be a JSON object.");
  return body as Record<string, unknown>;
}

// Earlier pairs at this table, newest first. Public fields only.
export async function GET() {
  try { return Response.json({ plates: listPlates() }, { headers: noStore }); } catch (error) { return failure(error); }
}

// Saves only when both seats chose "Both of us agree" on screen.
export async function POST(request: Request) {
  try {
    if (publicDemo()) throw new PlateStoreError("Plates can't be saved on the public demo.", 403);
    const body = await readBody(request);
    if (body.agreement !== "both_seats") throw new PlateStoreError("A plate is saved only when both seats agree.");
    const plate = savePlate(body.plate);
    return Response.json({ plate }, { status: 201, headers: noStore });
  } catch (error) { return failure(error); }
}

// Operator removal. The app listens on 127.0.0.1 only; this also refuses
// requests that arrive under another host name or from another site.
export async function DELETE(request: Request) {
  try {
    if (publicDemo()) throw new PlateStoreError("Saved plates can only be removed from this computer.", 403);
    const host = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
    const site = request.headers.get("sec-fetch-site");
    if (!["127.0.0.1", "localhost", "[::1]"].includes(host) || (site && site !== "same-origin" && site !== "none")) {
      throw new PlateStoreError("Saved plates can only be removed from this computer.", 403);
    }
    const body = await readBody(request);
    if (body.operator !== "remove-plate" || typeof body.id !== "string") throw new PlateStoreError("Removal needs the plate id and operator confirmation.");
    if (!deletePlate(body.id)) throw new PlateStoreError("That plate isn't on the table.", 404);
    return Response.json({ removed: body.id }, { headers: noStore });
  } catch (error) { return failure(error); }
}
