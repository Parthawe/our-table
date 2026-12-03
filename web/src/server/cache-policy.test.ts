import test from "node:test";
import assert from "node:assert/strict";
import { cacheControlFor } from "./cache-policy.ts";

const open = { gated: false, dev: false };

test("drawings and other public files are cached for a day, then revalidated", () => {
  for (const path of ["/table/ot_placemat_seatA_warm.webp", "/rims/met-5962.jpg", "/textures/fabric019.jpg", "/samples/soup-bread.svg", "/about/demo.mp4"]) {
    assert.equal(cacheControlFor(path, open), "public, max-age=86400, stale-while-revalidate=604800", path);
  }
});

test("hashed build files and the keepsake font are immutable", () => {
  assert.equal(cacheControlFor("/_next/static/media/Caveat_Variable-s.p.3tcsxjdleg7h2.ttf", open), "public, max-age=31536000, immutable");
  assert.equal(cacheControlFor("/_next/static/chunks/2fxk2nuhb4h7y.css", open), "public, max-age=31536000, immutable");
  assert.equal(cacheControlFor("/k/font", open), "public, max-age=604800, immutable");
});

test("pages, API routes, keepsakes and anything else stay no-store", () => {
  for (const path of ["/", "/about", "/table-mode", "/operator", "/api/version", "/api/live/status", "/k/0123456789abcdef0123456789abcdef",
    "/k/0123456789abcdef0123456789abcdef/image", "/table/README.md", "/table/sub/x.webp", "/seat-channel-worklet.js", "/table"]) {
    assert.equal(cacheControlFor(path, open), "no-store", path);
  }
});

test("behind the passcode, cached copies are private to the browser", () => {
  assert.equal(cacheControlFor("/table/ot_plate_seatA_1-white.webp", { gated: true, dev: false }), "private, max-age=86400, stale-while-revalidate=604800");
  assert.equal(cacheControlFor("/_next/static/chunks/a.js", { gated: true, dev: false }), "private, max-age=31536000, immutable");
  assert.equal(cacheControlFor("/api/live/status", { gated: true, dev: false }), "no-store");
});

test("development caches nothing", () => {
  assert.equal(cacheControlFor("/table/ot_background.webp", { gated: false, dev: true }), "no-store");
  assert.equal(cacheControlFor("/_next/static/chunks/a.js", { gated: false, dev: true }), "no-store");
});
