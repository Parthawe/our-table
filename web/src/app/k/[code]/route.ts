import { codePattern, keepsakeImage } from "../../../server/keepsakes.ts";

// The page a phone opens from the table's QR code: the painted dish, one line, and how to keep it.
// It's reached from other devices on the same network by its random code, so it has no other checks.
// The code is checked against [0-9a-f]{32} before it goes into the page.
const style = `@font-face{font-family:Caveat;src:url(/k/font) format("truetype");font-weight:400 700;font-display:swap}
*{box-sizing:border-box}
html{background-color:#fdfdfb;background-image:linear-gradient(rgba(255,255,255,.64),rgba(255,255,255,.64)),url(/textures/fabric019.jpg);background-size:auto,320px 320px}
body{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 24px 40px;color:#252923;font:16px/1.5 Arial,Helvetica,sans-serif;text-align:center}
img{display:block;width:min(100%,480px);height:auto;-webkit-touch-callout:default}
h1{margin:20px 0 0;font:600 clamp(34px,9vw,44px)/1.1 Caveat,cursive;color:#2e5233}
p{margin:10px 0 0;color:#595e54}
a{display:inline-block;margin-top:22px;padding:10px 22px;border-radius:99px;background:#3f6b30;color:#fff;font-size:15px;text-decoration:none}
a:focus-visible{outline:3px solid #2e5233;outline-offset:3px}`;

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // A removed or mistyped code gets the same page style and one line. Nothing from the request goes into it.
  if (!codePattern.test(code) || !keepsakeImage(code)) return page(`${head("Our Table")}<body><h1>This dish is no longer kept at the table.</h1></body></html>`, 404);
  return page(`${head("Your dish · Our Table")}<body><img src="/k/${code}/image" alt="The dish the two of you made at Our Table" width="480" height="480">
<h1>Your dish from Our Table</h1>
<p>Press and hold the dish to save it.</p>
<a href="/k/${code}/image" download="our-table-dish.png">Download</a></body></html>`);
}

const head = (title: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#fdfdfb"><title>${title}</title><style>${style}</style></head>`;

const page = (html: string, status = 200) => new Response(html, {
  status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
});
