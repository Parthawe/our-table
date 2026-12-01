import { codePattern, keepsakeImage } from "../../../server/keepsakes.ts";

// The page a phone opens from the table's QR code: the painted dish, ready to keep. Only the image, no words.
// It's reached from other devices on the same network by its random code, so it has no other checks.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!codePattern.test(code) || !keepsakeImage(code)) return new Response("This dish isn't here.", { status: 404, headers: { "cache-control": "no-store" } });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Your dish · Our Table</title>
<style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#fdfdfb;color:#2e5233;font-family:system-ui,sans-serif;padding:20px;box-sizing:border-box;text-align:center}
img{width:min(92vw,520px);height:auto}h1{font-size:22px;margin:0}p{margin:0;color:#5d6a59;font-size:15px}a{color:#3f6b30;font-weight:600}</style></head>
<body><h1>Your dish from Our Table</h1><img src="/k/${code}/image" alt="The dish the two of you made at Our Table">
<p>Press and hold the image to save it.</p><p><a href="/k/${code}/image" download="our-table-dish.png">Download the image</a></p></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
