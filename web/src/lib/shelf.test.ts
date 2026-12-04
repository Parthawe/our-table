import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { BOARD_SAMPLES, OURS_AT, WIDE_SPOTS, scrollRange, shelfOrder, spotFor } from "./shelf.ts";
import { replayEarlierPlates } from "./replay.ts";
import type { SavedPlate } from "./live-types.ts";

test("with the examples on the table, the shelf is the board's eleven painted plates with ours ninth", () => {
  const items = shelfOrder(replayEarlierPlates, { name: "Pe’je Maggi" });
  assert.equal(items.length, 12);
  assert.deepEqual(items.map((item) => item.name), [...BOARD_SAMPLES.slice(0, OURS_AT).map((item) => item.name), "Pe’je Maggi", ...BOARD_SAMPLES.slice(OURS_AT).map((item) => item.name)]);
  assert.equal(items[OURS_AT].ours, true);
  assert.equal(items[OURS_AT].name2, "पे’जे मॅगी");
  // English-only pairs get one line.
  assert.equal(items.find((item) => item.name === "Early Bus Breakfast")?.name2, undefined);
  // An example that has a saved story keeps it; the board's newer ones have only a name and a picture.
  assert.equal(items[0].plate?.id, "replay-dal-rice");
  assert.equal(items.find((item) => item.name === "Midnight Chai")?.plate, undefined);
  for (const item of BOARD_SAMPLES) assert.ok(existsSync(new URL(`../../public/table/${item.art}.webp`, import.meta.url)), item.art);
  assert.ok(existsSync(new URL("../../public/table/ot_shared_banner-wood.webp", import.meta.url)));
});

test("real plates are laid out oldest first, new pairs at the far end", () => {
  const plate = (id: string, name: string): SavedPlate => ({ id, name, saved_at: "", consent: "both_seats_agreed_on_screen", components: [], shapes: [], origins: [], combination_explanation: "", traces: [], motifs: [] });
  const newestFirst = [plate("plate-3", "Third"), plate("plate-2", "Second"), plate("plate-1", "First")];
  assert.deepEqual(shelfOrder(newestFirst, null).map((item) => item.name), ["First", "Second", "Third"]);
  assert.deepEqual(shelfOrder(newestFirst, { name: "Ours" }).map((item) => item.name), ["First", "Second", "Third", "Ours"]);
});

test("the board's spots, then rows carrying on to the right; the shelf scrolls until the last plate shows", () => {
  assert.deepEqual(spotFor(8, false), [1080, 660, 6]);
  assert.deepEqual(spotFor(11, false), WIDE_SPOTS[11]);
  assert.ok(spotFor(12, false)[0] > 1660);
  assert.equal(scrollRange(2, false), 0);
  assert.equal(scrollRange(12, false), 1660 + 125 + 40 - 1440);
  assert.ok(scrollRange(20, true) > 0);
});
