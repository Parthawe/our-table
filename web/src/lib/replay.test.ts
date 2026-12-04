import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createReplayBackend, replayCaptions, replayComposition, replayEarlierPlates, replayLangs, replayNames, replayStory, replayTexts,
} from "./replay.ts";

test("the replay follows the seat swap: Parth's Maggi from seat A in Marathi, Alfonssette's fish from seat B in English", () => {
  assert.deepEqual(replayLangs, { A: "mr", B: "en" });
  assert.deepEqual(replayNames, { A: "Parth", B: "Alfonssette" });
  const from = (id: string) => replayComposition.components.find((item) => item.id === id)?.source_slot;
  assert.equal(from("maggi"), "A");
  assert.equal(from("peas"), "A");
  assert.equal(from("crisp-fish"), "B");
  assert.equal(from("sauce"), "B");
  assert.match(replayComposition.origins.find((item) => item.slot === "A")!.summary, /Maggi/);
  assert.match(replayComposition.origins.find((item) => item.slot === "B")!.summary, /fish/);
  // A's words show on B's side in English; B's words show on A's side in Devanagari.
  for (const line of replayCaptions) {
    if (line.speaker === "A") assert.doesNotMatch(line.text, /[ऀ-ॿ]/, line.text);
    else assert.match(line.text, /[ऀ-ॿ]/, line.text);
  }
  assert.equal(replayCaptions.filter((line) => line.part === "ask").length, 1);
  assert.equal(replayCaptions.filter((line) => line.part === "answer").length, 1);
});

const source = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");

test("the demo replay plays a whole encounter without any request to /api/live/", async () => {
  const requests: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    requests.push(String(input instanceof Request ? input.url : input));
    throw new Error("The replay must not make requests.");
  }) as typeof fetch;
  try {
    const backend = createReplayBackend();
    const status = await backend.status();
    // Begin is enabled, while the MoMA shelf and both speech engines stay off, so their own requests never start.
    assert.equal(status?.claude, true);
    assert.equal(status?.moma, false);
    assert.equal(status?.speech.configured, false);
    assert.equal(status?.speech.browser, false);
    const plate = await backend.compose({ requestId: "r1", mealA: replayTexts.meal_a, mealB: replayTexts.meal_b });
    const components = plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot }));
    const layer = await backend.story({ requestId: "r2", mealA: replayTexts.meal_a, mealB: replayTexts.meal_b,
      listeningA: replayTexts.listening_a, listeningB: replayTexts.listening_b, components });
    const before = await backend.listPlates();
    const { plate: saved } = await backend.savePlate({ contributionId: "contribution-replay-test", agreement: "both_seats", plate: {
      components, shapes: plate.shapes, origins: plate.origins, combination_explanation: plate.combination_explanation, traces: layer.traces, motifs: layer.motifs,
    } });
    const after = await backend.listPlates();
    assert.equal(after.length, before.length + 1);
    assert.equal(after[0].id, saved.id);
    // A second replay starts from the authored plates again: nothing carries over between page loads.
    assert.equal((await createReplayBackend().listPlates()).length, replayEarlierPlates.length);
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.deepEqual(requests, []);
});

test("the encounter's server calls all go through the one backend, so replay can replace them", () => {
  for (const file of ["../components/live-encounter.tsx", "../components/cloth-traces.tsx", "../components/replay-driver.ts", "./replay.ts"]) {
    assert.doesNotMatch(source(file), /\/api\/live\/|fetch\(/, `${file} calls the server directly`);
  }
  // The replay never touches the saved-plate store or the ledger.
  assert.doesNotMatch(source("./replay.ts"), /\.data|ledger|node:fs|writeFile/);
});

test("the replay plate and the earlier plates are drawn with the table's food forms and fit the live shapes", () => {
  assert.equal(replayComposition.status, "ok");
  assert.ok(replayComposition.shapes.length > 8);
  const ids = new Set(replayComposition.components.map((item) => item.id));
  for (const shape of replayComposition.shapes) assert.ok(ids.has(shape.component_id), shape.component_id);
  for (const trace of replayStory.traces) {
    assert.ok(ids.has(trace.component_id));
    assert.notEqual(trace.listener_slot, trace.source_slot);
  }
  for (const quote of replayComposition.components.map((item) => item.evidence_quote)) {
    assert.ok(replayTexts.meal_a.includes(quote) || replayTexts.meal_b.includes(quote), quote);
  }
  assert.ok(replayEarlierPlates.length >= 4);
  for (const plate of replayEarlierPlates) {
    assert.ok(plate.shapes.length > 4, plate.id);
    assert.ok(plate.motifs.length >= 2, plate.id);
  }
});
