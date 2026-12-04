import { listPlates } from "../../../../../server/plates.ts";
import { handle } from "../../../../../server/respond.ts";
import { HOSTED_KEEP_DAYS, keepOrigin, qrPath, saveHostedKeepsake, saveKeepsake } from "../../../../../server/keepsakes.ts";
import { hostedLive, publicDemo } from "../../../../../server/public-mode.ts";
import { siteOrigin } from "../../../../../server/request-policy.ts";
import { LiveError } from "../../../../../server/errors.ts";
import { onlineStore } from "../../../../../server/db.ts";
import { saveKeepsakeOnline } from "../../../../../server/online-store.ts";

// After both people agree to keep it: store the painted dish as an image and return the phone link and
// its QR code. On the installation computer the link is on the local network, for a saved plate. On the
// online copy with a database, the picture is stored with the saved plate and the link is on this site.
// Without a database, only the picture and the dish's name are stored, for seven days. Online, the
// request counts against the same per-visitor limits as the paid calls (handle()).
export async function POST(request: Request) {
  return handle(request, async (body) => {
    if (publicDemo()) throw new LiveError("Keepsakes can't be saved on the public demo.", 403);
    if (hostedLive()) {
      const override = process.env.OUR_TABLE_KEEP_ORIGIN?.trim();
      const origin = override && /^https:\/\/[^\s/]+$/.test(override) ? override : siteOrigin(request);
      if (onlineStore()) {
        const url = `${origin}/k/${await saveKeepsakeOnline(body.plateId, body.png)}`;
        return { url, qr: qrPath(url) };
      }
      const url = `${origin}/k/${saveHostedKeepsake(body.name, body.png)}`;
      return { url, qr: qrPath(url), days: HOSTED_KEEP_DAYS };
    }
    const code = saveKeepsake(body.plateId, body.png, (id) => listPlates().some((plate) => plate.id === id));
    const url = `${keepOrigin(request.headers.get("host"))}/k/${code}`;
    return { url, qr: qrPath(url) };
  });
}
