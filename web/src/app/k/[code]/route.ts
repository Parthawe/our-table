import { HOSTED_KEEP_DAYS, codePattern, keepsakeImage, keepsakeName, keepsakePlateId } from "../../../server/keepsakes.ts";
import { listPlates } from "../../../server/plates.ts";
import { hostedLive } from "../../../server/public-mode.ts";
import { onlineStore } from "../../../server/db.ts";
import { keepsakeOnline } from "../../../server/online-store.ts";

const escape = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
// The name the pair gave the dish, if they named it and the plate is still on the table. The online
// copy keeps the name with the picture and never reads a plate store.
function dishName(code: string) {
  const kept = keepsakeName(code);
  if (kept) return kept;
  const plateId = keepsakePlateId(code);
  if (!plateId || hostedLive()) return null;
  try { return listPlates().find((plate) => plate.id === plateId)?.name ?? null; } catch { return null; }
}

// The page a phone opens from the table's QR code: the painted dish, one line, and how to keep it.
// It's reached from other devices on the same network by its random code, so it has no other checks.
// The code is checked against [0-9a-f]{32} before it goes into the page.
// Libre Caslon Text, the table's serif (build board v44 §1.3), from Google Fonts: the phone has its own
// connection; without one, Georgia stands in.
const fonts = `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:wght@400;700&display=swap">`;
const style = `*{box-sizing:border-box}
html{background:#ead9c4 url(/table/ot_background.webp) center/520px repeat}
body{margin:0;min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 24px 40px;color:#252923;font:21px/1.4 'Libre Caslon Text',Georgia,serif;text-align:center}
main{display:flex;flex-direction:column;align-items:center;width:100%}
img{display:block;width:min(100%,480px);height:auto;-webkit-touch-callout:default}
h1{margin:20px 0 0;padding:0 18px 12px;font:700 clamp(34px,9vw,44px)/1.1 'Libre Caslon Text',Georgia,serif;color:#8C3A1C;background:url(/table/ot_shared_name-line.webp) center bottom/100% auto no-repeat}
p{margin:12px 0 0;color:#5d554a}
a{position:relative;display:inline-block;margin-top:22px;padding:10px 22px;border-radius:99px;background:#2c55b5;color:#fff;font-size:15px;text-decoration:none}
a::after{content:"";position:absolute;left:50%;top:50%;width:max(100%,64px);height:max(100%,64px);translate:-50% -50%}
a:focus-visible{outline:3px solid #1f3d86;outline-offset:3px}`;

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // Online with a database, the picture and name come from there and the link doesn't expire.
  const online = onlineStore();
  const valid = codePattern.test(code);
  let kept: Awaited<ReturnType<typeof keepsakeOnline>> = null;
  if (online && valid) {
    try { kept = await keepsakeOnline(code); }
    // The database being out of reach isn't the dish being gone: the link should be tried again.
    catch { return page(`${head("Said Over Dinner")}<body><main><h1>The table can't reach its kept dishes right now.</h1><p>Your dish is still kept. Try this link again in a minute.</p></main></body></html>`, 503); }
  }
  // A removed or mistyped code gets the same page style and one line. Nothing from the request goes into it.
  if (!valid || (online ? !kept : !keepsakeImage(code))) return page(`${head("Said Over Dinner")}<body><main><h1>This dish is no longer kept at the table.</h1><a href="/">Visit Said Over Dinner</a></main></body></html>`, 404);
  const name = online ? kept?.name ?? null : dishName(code);
  const title = name ? escape(name) : "Your dish from Said Over Dinner";
  return page(`${head(name ? `${escape(name)} · Said Over Dinner` : "Your dish · Said Over Dinner")}<body><main><img src="/k/${code}/image" alt="The dish the two of you made at Said Over Dinner" width="480" height="480">
<h1>${title}</h1>
<p>${name ? "The dish the two of you made at Said Over Dinner. " : ""}Press and hold the dish to save it.${hostedLive() && !online ? ` This link works for ${HOSTED_KEEP_DAYS} days at most.` : ""}</p>
<a href="/k/${code}/image" download="said-over-dinner-dish.png">Download</a></main></body></html>`);
}

const head = (title: string) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#ead9c4"><title>${title}</title>${fonts}<style>${style}</style></head>`;

const page = (html: string, status = 200) => new Response(html, {
  status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" },
});
