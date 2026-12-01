import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { POST } from "../app/api/live/plates/keep/route.ts";

test("public demo refuses keepsake writes before reading a private plate store", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "our-table-public-keep-"));
  const keys = ["OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_HOSTED", "OUR_TABLE_PLATES_FILE", "OUR_TABLE_KEEP_DIR"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    process.env.OUR_TABLE_PUBLIC_DEMO = "1";
    // Public mode must win even if a deployment also leaves the hosted flag enabled.
    process.env.OUR_TABLE_HOSTED = "1";
    const file = path.join(root, "plates.json");
    const keep = path.join(root, "keeps");
    process.env.OUR_TABLE_PLATES_FILE = file;
    process.env.OUR_TABLE_KEEP_DIR = keep;
    const id = "plate-00000000-0000-0000-0000-000000000000";
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), Buffer.alloc(120)]).toString("base64");
    for (const contents of ["private malformed store: do not read", JSON.stringify({ version: 1, plates: [{ id, saved_at: "2026-12-01T00:00:00.000Z" }] })]) {
      writeFileSync(file, contents);
      const response = await POST(new Request("http://127.0.0.1:3100/api/live/plates/keep", {
        method: "POST", headers: { "content-type": "application/json", origin: "http://127.0.0.1:3100" },
        body: JSON.stringify({ plateId: id, png }),
      }));
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.match((await response.json()).error, /public demo/);
      assert.equal(readFileSync(file, "utf8"), contents);
      assert.equal(existsSync(keep), false, "no image, index or lock directory is created");
    }
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(root, { recursive: true, force: true });
  }
});
