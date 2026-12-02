import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PlateStoreError, deletePlate, listPlates, savePlate, toSavedPlate } from "./plates.ts";

// Private strings that must never reach the plates file.
const TYPED_A = "my dad fried the fish whole on sundays and let me pick the crispy tail";
const TYPED_B = "mum made vegetable maggi when I was sick and stirred in peas";
const QUOTE_A = "fried the fish whole";
const QUOTE_B = "vegetable maggi";
const LISTENER_QUOTE = "the crispy tail he was allowed to keep";

// A finished plate as the client holds it, including fields that must be dropped.
function finishedPlate() {
  return {
    status: "ok", review_reason: "", mealA: TYPED_A, mealB: TYPED_B,
    components: [
      { id: "crisp-fish", label: "Crisp fish", source_slot: "A", evidence_quote: QUOTE_A },
      { id: "maggi", label: "Vegetable Maggi", source_slot: "B", evidence_quote: QUOTE_B },
    ],
    origins: [{ slot: "B", summary: "The right seat remembers noodles made with care when they were unwell." },
      { slot: "A", summary: "The left seat remembers a father frying fish on Sundays." }],
    combination_explanation: "Fish and noodles share the plate as two kinds of looking after someone.",
    shapes: [
      { component_id: "crisp-fish", d: "M120 200 C140 160 200 160 220 200 Z", fill: "#c98a4b", stroke: "#3b3027", stroke_width: 2, opacity: 1 },
      { component_id: "maggi", d: "M220 220 q20 -10 40 0 t40 0", fill: "none", stroke: "#e2b04a", stroke_width: 3, opacity: 0.9 },
    ],
    collection_search_terms: ["fish", "noodles"],
    traces: [
      { id: "t-a", listener_slot: "B", source_slot: "A", component_id: "crisp-fish", wording: "quotation", text: LISTENER_QUOTE, explanation: "It sounded like a small privilege kept between them." },
      { id: "t-b", listener_slot: "A", source_slot: "B", component_id: "maggi", wording: "paraphrase", text: "Being fed something gentle when ill.", explanation: "The care stayed with the left seat." },
    ],
    motifs: [{ key: "pan", near_component_id: "crisp-fish", source_slot: "A", reason: "A pan for the Sunday frying." }],
  };
}

function withStore(run: (file: string) => void) {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-plates-"));
  const file = path.join(dir, "plates.json");
  const previous = process.env.OUR_TABLE_PLATES_FILE;
  process.env.OUR_TABLE_PLATES_FILE = file;
  try { run(file); } finally {
    if (previous === undefined) delete process.env.OUR_TABLE_PLATES_FILE; else process.env.OUR_TABLE_PLATES_FILE = previous;
    rmSync(dir, { recursive: true, force: true });
  }
}

test("an empty table lists no plates", () => withStore(() => {
  assert.deepEqual(listPlates(), []);
}));

test("saving keeps the public fields and lists newest first", () => withStore(() => {
  const first = savePlate(finishedPlate(), new Date("2026-11-30T10:00:00Z"));
  const second = savePlate(finishedPlate(), new Date("2026-11-30T11:00:00Z"));
  assert.match(first.id, /^plate-[0-9a-f-]{36}$/);
  assert.notEqual(first.id, second.id);
  assert.deepEqual(listPlates().map((plate) => plate.id), [second.id, first.id]);
  const saved = listPlates()[0];
  assert.equal(saved.saved_at, "2026-11-30T11:00:00.000Z");
  assert.equal(saved.consent, "both_seats_agreed_on_screen");
  assert.deepEqual(saved.components, [
    { id: "crisp-fish", label: "Crisp fish", source_slot: "A" },
    { id: "maggi", label: "Vegetable Maggi", source_slot: "B" },
  ]);
  assert.deepEqual(saved.origins.map((origin) => origin.slot), ["A", "B"]);
  assert.equal(saved.shapes.length, 2);
  assert.equal(saved.combination_explanation, finishedPlate().combination_explanation);
  assert.deepEqual(saved.motifs, finishedPlate().motifs);
}));

test("nothing private is written to disk", () => withStore((file) => {
  savePlate(finishedPlate());
  const raw = readFileSync(file, "utf8");
  for (const secret of [TYPED_A, TYPED_B, QUOTE_A, QUOTE_B, LISTENER_QUOTE]) assert.ok(!raw.includes(secret), `stored: ${secret}`);
  for (const key of ["evidence_quote", "mealA", "mealB", "review_reason", "collection_search_terms", "quotation"]) assert.ok(!raw.includes(key), `stored key: ${key}`);
  const [plate] = listPlates();
  const quoted = plate.traces.find((trace) => trace.id === "t-a")!;
  assert.equal(quoted.text, "");
  assert.equal(quoted.explanation, "It sounded like a small privilege kept between them.");
  assert.equal(plate.traces.find((trace) => trace.id === "t-b")!.text, "Being fed something gentle when ill.");
}));

test("plates that aren't finished two-story plates are refused", () => withStore((file) => {
  const oneSeat = finishedPlate();
  oneSeat.components = oneSeat.components.map((item) => ({ ...item, source_slot: "A" }));
  const badPath = finishedPlate();
  badPath.shapes[0].d = "<script>alert(1)</script>";
  const badColor = finishedPlate();
  badColor.shapes[0].fill = "url(#x)";
  const badMotif = finishedPlate();
  badMotif.motifs[0].key = "knife";
  const oneOrigin = finishedPlate();
  oneOrigin.origins = oneOrigin.origins.slice(0, 1);
  const duplicate = finishedPlate();
  duplicate.components[1].id = "crisp-fish";
  for (const input of [null, "plate", {}, oneSeat, badPath, badColor, badMotif, oneOrigin, duplicate]) {
    assert.throws(() => savePlate(input), PlateStoreError);
  }
  assert.throws(() => readFileSync(file), { code: "ENOENT" });
}));

test("shapes for unknown foods are dropped", () => {
  const input = finishedPlate();
  input.shapes.push({ component_id: "ghost", d: "M0 0 L10 10", fill: "none", stroke: "#000000", stroke_width: 1, opacity: 1 });
  assert.equal(toSavedPlate(input).shapes.length, 2);
});

test("a named dish keeps its name; older plates without one still load", () => withStore(() => {
  const named = toSavedPlate({ ...finishedPlate(), name: "  Sunday   Fish Maggi " });
  assert.equal(named.name, "Sunday Fish Maggi");
  assert.equal("name" in toSavedPlate(finishedPlate()), false);
  assert.throws(() => toSavedPlate({ ...finishedPlate(), name: "x".repeat(41) }));
  savePlate({ ...finishedPlate(), name: "Sunday Fish Maggi" });
  savePlate(finishedPlate());
  // Both save within the same millisecond, so compare without depending on their order.
  assert.deepEqual(listPlates().map((plate) => plate.name ?? "").sort(), ["", "Sunday Fish Maggi"]);
}));

test("deleting removes only that plate", () => withStore(() => {
  const keep = savePlate(finishedPlate());
  const remove = savePlate(finishedPlate());
  assert.equal(deletePlate(remove.id), true);
  assert.deepEqual(listPlates().map((plate) => plate.id), [keep.id]);
  assert.equal(deletePlate(remove.id), false);
  assert.throws(() => deletePlate("../../etc/passwd"), PlateStoreError);
}));

test("a damaged file is never overwritten", () => withStore((file) => {
  writeFileSync(file, "{not json");
  assert.throws(() => savePlate(finishedPlate()), PlateStoreError);
  assert.throws(() => listPlates(), PlateStoreError);
  assert.equal(readFileSync(file, "utf8"), "{not json");
}));
