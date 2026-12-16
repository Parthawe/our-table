import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { HOSTED_KEEP_DAYS, HOSTED_MAX, keepsakeImage, keepsakeName, keepsakePlateId, saveHostedKeepsake } from "./keepsakes.ts";
import { resetVisitorLimits } from "./visitor-limit.ts";

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(120, 7)]).toString("base64");
const DAY = 24 * 60 * 60 * 1000;

function withEnv(values: Record<string, string | undefined>, run: (dir: string) => void | Promise<void>) {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-hosted-keep-"));
  const all = { OUR_TABLE_KEEP_DIR: path.join(dir, "keeps"), ...values };
  const previous = Object.fromEntries(Object.keys(all).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(all)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  return Promise.resolve(run(dir)).finally(() => {
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    rmSync(dir, { recursive: true, force: true });
  });
}

test("an online keepsake keeps only the picture and the name, and is gone after seven days", () => withEnv({}, () => {
  const now = Date.parse("2026-12-04T12:00:00.000Z");
  const code = saveHostedKeepsake("Pe'je\u0007 Maggi", PNG, now);
  assert.equal(keepsakeName(code, now), "Pe'je Maggi", "control characters are dropped");
  assert.equal(keepsakePlateId(code, now), "", "no plate store is involved");
  assert.ok(keepsakeImage(code, now + (HOSTED_KEEP_DAYS * DAY) - 1000));
  assert.equal(keepsakeImage(code, now + HOSTED_KEEP_DAYS * DAY), null);
  assert.equal(keepsakeName(code, now + HOSTED_KEEP_DAYS * DAY), null);
  const index = JSON.parse(readFileSync(path.join(process.env.OUR_TABLE_KEEP_DIR!, "index.json"), "utf8"));
  assert.deepEqual(Object.keys(index[0]).sort(), ["code", "expires_at", "name", "plate_id", "saved_at"]);
  // The next save clears the expired one's file and entry.
  const later = saveHostedKeepsake("", PNG, now + 8 * DAY);
  assert.deepEqual(readdirSync(process.env.OUR_TABLE_KEEP_DIR!).sort(), [`${later}.png`, "index.json"]);
  assert.equal(keepsakeName(later, now + 8 * DAY), null, "an unnamed dish keeps no name");
  assert.throws(() => saveHostedKeepsake("x", Buffer.from("<svg/>").toString("base64"), now), /isn't a PNG/);
}));

test("the online copy keeps at most HOSTED_MAX keepsakes, dropping the oldest", () => withEnv({}, () => {
  const now = Date.parse("2026-12-04T12:00:00.000Z");
  const codes = Array.from({ length: HOSTED_MAX + 2 }, (_, i) => saveHostedKeepsake(`Dish ${i}`, PNG, now + i));
  assert.equal(keepsakeImage(codes[0], now), null);
  assert.equal(keepsakeImage(codes[1], now), null);
  assert.ok(keepsakeImage(codes[2], now));
  assert.equal(readdirSync(process.env.OUR_TABLE_KEEP_DIR!).filter((file) => file.endsWith(".png")).length, HOSTED_MAX);
}));

test("on the open online copy the keep route saves the picture and name, links to the site, and never reads a plate store", () => withEnv({
  OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: "1", OUR_TABLE_PUBLIC_DEMO: undefined, OUR_TABLE_KEEP_ORIGIN: undefined, OUR_TABLE_PLATES_FILE: undefined,
}, async (dir) => {
  const plates = path.join(dir, "plates.json");
  process.env.OUR_TABLE_PLATES_FILE = plates;
  writeFileSync(plates, "private store must not be read on a host");
  resetVisitorLimits();
  const { POST } = await import("../app/api/live/plates/keep/route.ts");
  const { GET } = await import("../app/k/[code]/route.ts");
  const response = await POST(new Request("http://localhost:10000/api/live/plates/keep", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-proto": "https", origin: "https://localhost:10000" },
    body: JSON.stringify({ plateId: "on-screen-1", png: PNG, name: "Sunday <b>Fish</b>", transcript: "never stored" }),
  }));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.match(data.url, /^https:\/\/localhost:10000\/k\/[0-9a-f]{32}$/);
  assert.ok(data.qr.size >= 21);
  const code = data.url.split("/").pop();
  assert.doesNotMatch(readFileSync(path.join(process.env.OUR_TABLE_KEEP_DIR!, "index.json"), "utf8"), /never stored/);
  const html = await (await GET(new Request(data.url), { params: Promise.resolve({ code }) })).text();
  assert.match(html, /<h1>Sunday &#60;b&#62;Fish&#60;\/b&#62;<\/h1>/);
  assert.match(html, /7 days at most/);
  assert.equal(readFileSync(plates, "utf8"), "private store must not be read on a host");
  resetVisitorLimits();
}));
