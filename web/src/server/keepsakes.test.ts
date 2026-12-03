import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { codePattern, keepOrigin, keepsakeImage, qrPath, removeKeepsakesFor, saveKeepsake } from "./keepsakes.ts";

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(120, 7)]).toString("base64");
const plateId = "plate-0f8fad5b-d9cb-469f-a165-70867728950e";

function withDir(run: () => void | Promise<void>) {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-keep-"));
  const previous = process.env.OUR_TABLE_KEEP_DIR;
  process.env.OUR_TABLE_KEEP_DIR = dir;
  return Promise.resolve(run()).finally(() => {
    if (previous === undefined) delete process.env.OUR_TABLE_KEEP_DIR; else process.env.OUR_TABLE_KEEP_DIR = previous;
    rmSync(dir, { recursive: true, force: true });
  });
}

test("a keepsake is saved only for a real plate, only as a PNG, under an unguessable code", () => withDir(() => {
  const code = saveKeepsake(plateId, PNG, (id) => id === plateId);
  assert.match(code, codePattern);
  assert.ok(keepsakeImage(code)?.length);
  assert.throws(() => saveKeepsake("plate-not-real", PNG, () => true), /isn't valid/);
  assert.throws(() => saveKeepsake(plateId, PNG, () => false), /isn't on the table/);
  assert.throws(() => saveKeepsake(plateId, Buffer.from("<svg/>").toString("base64"), () => true), /isn't a PNG/);
  assert.equal(keepsakeImage("../../etc/passwd"), null);
  assert.equal(keepsakeImage("0".repeat(32)), null);
}));

test("removing a plate removes its keepsake images and links", () => withDir(() => {
  const code = saveKeepsake(plateId, PNG, () => true);
  removeKeepsakesFor(plateId);
  assert.equal(keepsakeImage(code), null);
}));

test("saves from several processes at once keep every index entry", () => withDir(async () => {
  const dir = process.env.OUR_TABLE_KEEP_DIR!;
  const source = path.join(path.dirname(fileURLToPath(import.meta.url)), "keepsakes.ts");
  const script = `const { saveKeepsake } = await import(${JSON.stringify(source)});
    for (let i = 0; i < 25; i += 1) saveKeepsake(${JSON.stringify(plateId)}, ${JSON.stringify(PNG)}, () => true);`;
  await Promise.all(Array.from({ length: 4 }, () => promisify(execFile)(process.execPath,
    ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "--input-type=module", "-e", script],
    { env: { ...process.env, OUR_TABLE_KEEP_DIR: dir } })));
  const index = JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8"));
  assert.equal(index.length, 100);
  assert.equal(readdirSync(dir).filter((file) => file.endsWith(".png")).length, 100);
  removeKeepsakesFor(plateId);
  assert.deepEqual(JSON.parse(readFileSync(path.join(dir, "index.json"), "utf8")), []);
}));

test("a held index lock refuses a save without leaving an orphan image; a crashed one is cleared", () => withDir(() => {
  const dir = process.env.OUR_TABLE_KEEP_DIR!;
  const lock = path.join(dir, "index.json.lock");
  writeFileSync(lock, "another save");
  assert.throws(() => saveKeepsake(plateId, PNG, () => true), /busy/);
  assert.deepEqual(readdirSync(dir).filter((file) => file.endsWith(".png")), []);
  const old = new Date(Date.now() - 60_000);
  utimesSync(lock, old, old);
  const code = saveKeepsake(plateId, PNG, () => true);
  assert.ok(keepsakeImage(code));
  assert.deepEqual(readdirSync(dir).sort(), [`${code}.png`, "index.json"]);
}));

test("the phone link uses this computer's network address and the table's port, unless overridden", () => {
  assert.match(keepOrigin("127.0.0.1:3100"), /^http:\/\/[\d.]+:3100$/);
  const previous = process.env.OUR_TABLE_KEEP_ORIGIN;
  process.env.OUR_TABLE_KEEP_ORIGIN = "http://table.local:3100";
  try { assert.equal(keepOrigin("127.0.0.1:3100"), "http://table.local:3100"); }
  finally { if (previous === undefined) delete process.env.OUR_TABLE_KEEP_ORIGIN; else process.env.OUR_TABLE_KEEP_ORIGIN = previous; }
});

test("the QR code is plain path data", () => {
  const { size, d } = qrPath("http://192.168.1.20:3100/k/" + "a".repeat(32));
  assert.ok(size >= 21);
  assert.match(d, /^(M\d+ \d+h1v1h-1z)+$/);
});

test("the keep route refuses requests from other sites or hosts, and the phone page 404s unknown codes", async () => {
  const { POST } = await import("../app/api/live/plates/keep/route.ts");
  const { GET } = await import("../app/k/[code]/route.ts");
  const body = JSON.stringify({ plateId, png: PNG });
  const foreign = await POST(new Request("http://127.0.0.1:3100/api/live/plates/keep", { method: "POST", headers: { "content-type": "application/json", origin: "https://elsewhere.example" }, body }));
  assert.equal(foreign.status, 403);
  const hosted = await POST(new Request("https://table.example/api/live/plates/keep", { method: "POST", headers: { "content-type": "application/json" }, body }));
  assert.equal(hosted.status, 403);
  const missing = await GET(new Request("http://192.168.1.20:3100/k/" + "b".repeat(32)), { params: Promise.resolve({ code: "b".repeat(32) }) });
  assert.equal(missing.status, 404);
  const malformed = await GET(new Request("http://192.168.1.20:3100/k/nope<script>"), { params: Promise.resolve({ code: "nope<script>" }) });
  assert.equal(malformed.status, 404);
  for (const response of [missing, malformed]) {
    assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(response.headers.get("cache-control"), "no-store");
    const html = await response.text();
    assert.match(html, /<h1>This dish is no longer kept at the table\.<\/h1>/);
    assert.match(html, /font-family:Caveat/, "the same style as the keepsake page");
    assert.doesNotMatch(html, /nope|<script>|b{32}|<img/, "nothing from the request is echoed");
  }
});

test("the phone page shows the dish's name, escaped, when the pair named it", () => withDir(async () => {
  const store = mkdtempSync(path.join(tmpdir(), "our-table-keep-plates-"));
  const previous = process.env.OUR_TABLE_PLATES_FILE;
  process.env.OUR_TABLE_PLATES_FILE = path.join(store, "plates.json");
  try {
    const { savePlate } = await import("./plates.ts");
    const { GET } = await import("../app/k/[code]/route.ts");
    const shapes = [{ component_id: "a", d: "M0 0 L10 10 Z", fill: "#aa5533", stroke: "none", stroke_width: 0, opacity: 1 }];
    const base = {
      components: [{ id: "a", label: "Fish", source_slot: "A" }, { id: "b", label: "Maggi", source_slot: "B" }],
      shapes, origins: [{ slot: "A", summary: "Fish." }, { slot: "B", summary: "Maggi." }],
      combination_explanation: "Both.", traces: [], motifs: [],
    };
    const named = savePlate({ ...base, name: "Sunday <b>Fish</b>" });
    const plain = savePlate(base);
    const page = async (id: string) => {
      const code = saveKeepsake(id, PNG, () => true);
      return (await GET(new Request(`http://192.168.1.20:3100/k/${code}`), { params: Promise.resolve({ code }) })).text();
    };
    const namedHtml = await page(named.id);
    assert.match(namedHtml, /<h1>Sunday &#60;b&#62;Fish&#60;\/b&#62;<\/h1>/);
    assert.doesNotMatch(namedHtml, /<b>Fish/);
    assert.match(await page(plain.id), /<h1>Your dish from Said Over Dinner<\/h1>/);
  } finally {
    if (previous === undefined) delete process.env.OUR_TABLE_PLATES_FILE; else process.env.OUR_TABLE_PLATES_FILE = previous;
    rmSync(store, { recursive: true, force: true });
  }
}));
