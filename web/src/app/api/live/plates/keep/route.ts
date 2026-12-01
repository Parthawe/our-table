import { listPlates } from "../../../../../server/plates.ts";
import { handle } from "../../../../../server/respond.ts";
import { keepOrigin, qrPath, saveKeepsake } from "../../../../../server/keepsakes.ts";
import { hostedLive, publicDemo } from "../../../../../server/public-mode.ts";
import { LiveError } from "../../../../../server/errors.ts";

// After both people agree to save: store the painted dish as an image and return the phone link and its QR code.
// Local table only (handle() enforces a same-origin request on this computer).
export async function POST(request: Request) {
  return handle(request, async (body) => {
    if (publicDemo()) throw new LiveError("Keepsakes can't be saved on the public demo.", 403);
    if (hostedLive()) throw new LiveError("This online copy doesn't keep plates.", 403);
    const code = saveKeepsake(body.plateId, body.png, (id) => listPlates().some((plate) => plate.id === id));
    const url = `${keepOrigin(request.headers.get("host"))}/k/${code}`;
    return { url, qr: qrPath(url) };
  });
}
