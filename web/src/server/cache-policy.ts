// The Cache-Control header the proxy (src/proxy.ts) puts on each response.
//
// Pages, API routes and keepsakes stay no-store: pages read runtime flags (hosted, open, public demo)
// and the passcode, the API answers are per visitor, and a keepsake is one pair's dish.
//
// Static files are cached so the drawings and the font aren't fetched again on every view:
// - /_next/static: the build names every file by its content hash (JS, CSS, next/font's fonts, and
//   the drawings the stylesheets import), so a year with `immutable` is safe.
// - Files served from web/public (the table's AI-generated art in /table, the rims, textures, sample SVGs,
//   anything put in /about): their names carry no hash, and the art may still be replaced before the
//   December 4 submission. A browser treats a copy as fresh for a day; for a further week it shows
//   the copy it has while checking for a new one in the background (the ETag makes that check a
//   304 when nothing changed). So a replaced drawing can take one extra view, or up to a day for a
//   browser that already has it, to appear. A hard reload fetches it at once.
//
// While the passcode gate is on, cached copies are `private`: the browser keeps them, a shared cache
// on the way doesn't. In development everything stays no-store, as before, so edits show at once.
const HASHED = /^\/_next\/static\//;
const PUBLIC_FILE = /^\/(table|rims|textures|samples|about)\/[^/]+\.(webp|jpe?g|png|svg|mp4|webm)$/;
// The tab and home-screen icons (src/app/icon.svg, apple-icon.png) and the shared-link picture: same rule.
const SITE_IMAGE = /^\/(icon\.svg|apple-icon\.png|og\.jpg)$/;

const ART_MAX_AGE = "max-age=86400, stale-while-revalidate=604800";

export function cacheControlFor(pathname: string, { gated, dev }: { gated: boolean; dev: boolean }) {
  if (dev) return "no-store";
  const scope = gated ? "private" : "public";
  if (HASHED.test(pathname)) return `${scope}, max-age=31536000, immutable`;
  if (PUBLIC_FILE.test(pathname) || SITE_IMAGE.test(pathname)) return `${scope}, ${ART_MAX_AGE}`;
  return "no-store";
}
