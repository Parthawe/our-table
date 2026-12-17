import { codePattern, keepsakeImage } from "../../../../server/keepsakes.ts";
import { onlineStore } from "../../../../server/db.ts";
import { keepsakeOnline } from "../../../../server/online-store.ts";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let png: Buffer | null;
  if (!codePattern.test(code)) png = null;
  else if (onlineStore()) {
    try { png = (await keepsakeOnline(code))?.png ?? null; }
    catch { return new Response("The table can't reach its kept dishes right now. Try again in a minute.", { status: 503, headers: { "cache-control": "no-store", "retry-after": "60" } }); }
  } else png = keepsakeImage(code);
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "private, max-age=3600", "x-robots-tag": "noindex, nofollow" } });
}
