import { keepsakeImage } from "../../../../server/keepsakes.ts";
import { onlineStore } from "../../../../server/db.ts";
import { keepsakeOnline } from "../../../../server/online-store.ts";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const png = onlineStore() ? (await keepsakeOnline(code).catch(() => null))?.png ?? null : keepsakeImage(code);
  if (!png) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "private, max-age=3600", "x-robots-tag": "noindex, nofollow" } });
}
