import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { replayComposition, replayStory } from "../lib/replay.ts";
import { deletePlate, listPlates } from "./plates.ts";
import { POST } from "../app/api/live/plates/route.ts";

test("a lost save response can be retried across processes without duplicating or reviving a contribution", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-save-retry-"));
  const keys = ["OUR_TABLE_PLATES_FILE", "OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_HOSTED"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const plate = { ...replayComposition, ...replayStory };
  const identity = "contribution-fictional-test";
  const request = (id: unknown, input = plate) => new Request("http://127.0.0.1/api/live/plates", { method: "POST",
    headers: { "content-type": "application/json" }, body: JSON.stringify({ agreement: "both_seats", contributionId: id, plate: input }) });
  try {
    const file = path.join(dir, "plates.json");
    process.env.OUR_TABLE_PLATES_FILE = file;
    process.env.OUR_TABLE_PUBLIC_DEMO = "0";
    process.env.OUR_TABLE_HOSTED = "0";
    const saved = await (await POST(request(identity))).json(); // Imagine this response was lost.
    const store = readFileSync(file, "utf8");
    const source = fileURLToPath(new URL("./plates.ts", import.meta.url));
    const again = JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--input-type=module", "-e",
      `const {savePlate}=await import(${JSON.stringify(source)}); console.log(JSON.stringify(savePlate(${JSON.stringify(plate)},new Date(),${JSON.stringify(identity)})))`],
      { env: { ...process.env }, encoding: "utf8" }));
    assert.equal(again.id, saved.plate.id);
    assert.equal(listPlates().length, 1);
    assert.equal(readFileSync(file, "utf8"), store, "exact retries do not rewrite time or storage");
    assert.equal((await POST(request(identity, { ...plate, combination_explanation: "A different fictional combination." }))).status, 409);
    assert.equal((await POST(request("contribution-another-pair"))).status, 201);
    assert.equal(listPlates().length, 2, "similar stories from another encounter remain independent");
    const script = `const {savePlate}=await import(${JSON.stringify(source)}); console.log(savePlate(${JSON.stringify(plate)},new Date(),"contribution-concurrent-pair").id)`;
    const concurrent = await Promise.all(Array.from({ length: 4 }, () => promisify(execFile)(process.execPath,
      ["--experimental-strip-types", "--input-type=module", "-e", script], { env: { ...process.env } })));
    assert.equal(new Set(concurrent.map((result) => result.stdout.trim())).size, 1);
    assert.equal(listPlates().length, 3, "concurrent first attempts create one contribution");
    assert.equal((await POST(request(undefined))).status, 400);
    deletePlate(saved.plate.id);
    assert.equal((await POST(request(identity))).status, 410, "a retry cannot undo operator removal");
    assert.equal(listPlates().length, 2);
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(dir, { recursive: true, force: true });
  }
});
