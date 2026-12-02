import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { deletePlate, listPlates, savePlate, toSavedPlate, PlateStoreError } from "./plates.ts";
import { replayComposition, replayStory } from "../lib/replay.ts";
import { GET } from "../app/api/live/plates/route.ts";

test("damaged saved records fail before delivery or mutation and leave the file intact", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-stored-schema-"));
  const keys = ["OUR_TABLE_PLATES_FILE", "OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_HOSTED"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const input = { ...replayComposition, ...replayStory };
  const good = toSavedPlate(input);
  try {
    const file = path.join(dir, "plates.json");
    process.env.OUR_TABLE_PLATES_FILE = file;
    process.env.OUR_TABLE_PUBLIC_DEMO = "0";
    process.env.OUR_TABLE_HOSTED = "0";
    const invalid = [null, { ...good, saved_at: "yesterday" }, { ...good, motifs: undefined },
      { ...good, components: [] }, { ...good, consent: "not-agreed" },
      { ...good, motifs: [{ key: "script", source_slot: "A", near_component_id: "", reason: "" }] },
      { ...good, shapes: [{ ...good.shapes[0], fill: "url(https://example.invalid)" }] },
      { ...good, shapes: [{ ...good.shapes[0], component_id: "unknown" }] },
      { ...good, origins: [good.origins[0], good.origins[0]] },
      { ...good, traces: [{ ...good.traces[0], wording: "quotation" }] },
      { ...good, mealA: "Fictional private input must not be delivered." }];
    for (const plates of [...invalid.map((plate) => [plate]), [good, good]]) {
      const contents = JSON.stringify({ version: 1, plates });
      writeFileSync(file, contents);
      assert.throws(listPlates, PlateStoreError);
      assert.throws(() => savePlate(input), PlateStoreError);
      assert.throws(() => deletePlate(good.id), PlateStoreError);
      const response = await GET(new Request("http://127.0.0.1/api/live/plates"));
      assert.equal(response.status, 500);
      assert.deepEqual(Object.keys(await response.json()), ["error"]);
      assert.equal(readFileSync(file, "utf8"), contents);
    }
    writeFileSync(file, JSON.stringify({ version: 1, plates: [good] }));
    assert.deepEqual(listPlates(), [good], "existing valid v1 records remain readable");
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(dir, { recursive: true, force: true });
  }
});
