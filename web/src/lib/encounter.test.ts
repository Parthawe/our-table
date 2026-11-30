import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { acceptsNoteResponse, canBrowse, currentNoteRequest, hasResult, initialState, reduceEncounter, visibleTraces } from "./encounter.ts";
import type { State } from "./encounter.ts";
import { checkSample, earlierPlate, ownFood, ownPlate } from "./sample-data.ts";
import type { Turn } from "./sample-data.ts";
import { readSampleNote } from "./notes.ts";

function begin() {
  let state = reduceEncounter(initialState(), { type: "continue", expected: "warmup" });
  state = reduceEncounter(state, { type: "continue", expected: "notice" });
  return state;
}
function complete(state: State, turn: Turn) {
  state = reduceEncounter(state, { type: "show", expected: turn });
  return reduceEncounter(state, { type: "done", expected: turn });
}
function revealed() {
  let state = begin();
  for (const turn of ["meal_a", "meal_b", "listening_a", "listening_b"] as const) state = complete(state, turn);
  return state;
}
function named() {
  return reduceEncounter(reduceEncounter(revealed(), { type: "name" }), { type: "named" });
}

test("archive, naming, details and Done cannot bypass required turns; duplicate completion is ignored", () => {
  let state = initialState();
  for (const action of [{ type: "browse" }, { type: "name" }, { type: "named" }, { type: "detail", id: "fish" }] as const) {
    assert.equal(reduceEncounter(state, action), state);
  }
  state = begin();
  assert.equal(reduceEncounter(state, { type: "done", expected: "meal_a" }), state);
  state = complete(state, "meal_a");
  assert.equal(state.stage, "meal_b");
  assert.equal(reduceEncounter(state, { type: "done", expected: "meal_a" }), state);
  assert.equal(reduceEncounter(state, { type: "show", expected: "listening_a" }), state);
  assert.equal(state.food, null);
});

test("one immutable food asset is fixed after both meals; listening changes only the independent layer", () => {
  let state = complete(complete(begin(), "meal_a"), "meal_b");
  const food = state.food;
  assert.equal(food, ownFood);
  assert.ok(Object.isFrozen(food));
  assert.equal(state.mealRevision, 1);
  assert.equal(state.storyRevision, 0);
  assert.deepEqual(visibleTraces(state), []);
  assert.equal(hasResult(state), false);
  state = complete(state, "listening_a");
  assert.equal(state.storyRevision, 1);
  assert.deepEqual(visibleTraces(state).map((trace) => trace.id), ["mother-phrase"]);
  assert.equal(hasResult(state), false);
  state = complete(state, "listening_b");
  assert.equal(state.storyRevision, 2);
  assert.equal(visibleTraces(state).length, 2);
  assert.equal(state.food, food);
  assert.equal(state.mealRevision, 1);
  assert.equal(state.capture, "stopped");
  assert.equal(state.stage, "reveal");
  const hidden = reduceEncounter(state, { type: "toggle_layer" });
  assert.equal(hidden.food, food);
  assert.equal(hidden.storyRevision, 2);
  assert.equal(hidden.storyVisible, false);
});

test("Pass leaves missing evidence absent, blocks reveal, and never invents a result", () => {
  for (const missing of ["meal_a", "meal_b", "listening_a", "listening_b"] as const) {
    let state = begin();
    for (const turn of ["meal_a", "meal_b", "listening_a", "listening_b"] as const) {
      if (turn === missing) break;
      state = complete(state, turn);
    }
    state = reduceEncounter(state, { type: "pass", expected: missing });
    assert.equal(state.stage, "incomplete");
    assert.equal(state.missingTurn, missing);
    assert.ok(!state.completedTurns.includes(missing));
    assert.equal(hasResult(state), false);
    assert.equal(canBrowse(state), false);
    assert.equal(state.capture, "stopped");
  }
});

test("one personal note replaces the other, preserves food, and rejects stale/closed/reset requests", () => {
  let state = reduceEncounter(revealed(), { type: "detail", id: "fish" });
  const fish = currentNoteRequest(state)!;
  assert.equal(readSampleNote(state, fish)?.title, "Crisp fish");
  state = reduceEncounter(state, { type: "detail", id: "noodles" });
  const noodles = currentNoteRequest(state)!;
  assert.equal(readSampleNote(state, noodles)?.sections[0].title, "From the right seat's story");
  assert.equal(readSampleNote(state, fish), null);
  assert.equal(acceptsNoteResponse(state, { ...noodles, note: { ...noodles.note, contribution_id: earlierPlate.id } }), false);
  assert.equal(state.food, ownFood);
  assert.equal(reduceEncounter(state, { type: "detail", id: "unavailable" }), state);
  state = reduceEncounter(state, { type: "close_note" });
  assert.equal(state.selection.note, null);
  assert.equal(readSampleNote(state, noodles), null);
  state = reduceEncounter(state, { type: "reset" });
  assert.equal(readSampleNote(state, fish), null);
});

test("physical naming gates browsing; overview/origins/Close/return keep their distinct effects", () => {
  let state = revealed();
  assert.equal(reduceEncounter(state, { type: "browse" }), state);
  state = reduceEncounter(state, { type: "name" });
  assert.equal(canBrowse(state), false);
  state = reduceEncounter(state, { type: "named" });
  assert.equal(canBrowse(state), true);
  state = reduceEncounter(state, { type: "browse" });
  assert.equal(state.selection.active_contribution_id, ownPlate.id);
  assert.equal(state.selection.selected_archive_id, earlierPlate.id);
  assert.equal(state.selection.note, null);
  assert.equal(reduceEncounter(state, { type: "detail", id: "fish" }), state);
  state = reduceEncounter(state, { type: "select_earlier" });
  const overview = currentNoteRequest(state)!;
  assert.equal(readSampleNote(state, overview)?.sections.length, 0);
  state = reduceEncounter(state, { type: "origins" });
  const origins = currentNoteRequest(state)!;
  assert.equal(readSampleNote(state, overview), null);
  assert.equal(readSampleNote(state, origins)?.sections.length, 2);
  state = reduceEncounter(state, { type: "overview" });
  assert.equal(state.selection.note?.view, "archive_overview");
  state = reduceEncounter(state, { type: "close_note" });
  assert.equal(state.selection.selected_archive_id, earlierPlate.id);
  assert.equal(state.selection.note, null);
  state = reduceEncounter(state, { type: "return" });
  assert.equal(state.selection.view, "our_plate");
  assert.equal(state.selection.selected_archive_id, null);
  assert.equal(state.selection.active_contribution_id, ownPlate.id);
  assert.equal(state.selection.keepsake_target_id, null);
  assert.equal(state.food, ownFood);
  assert.equal(state.storyRevision, 2);
  assert.equal(state.named, true);
  assert.equal(readSampleNote(state, origins), null);
});

test("end confirmation pauses progression; Finish preserves own result; reset/reload start clean", () => {
  const paused = reduceEncounter(begin(), { type: "ask_end" });
  assert.equal(reduceEncounter(paused, { type: "show", expected: "meal_a" }), paused);
  assert.equal(reduceEncounter(paused, { type: "cancel_end" }).stage, "meal_a");
  assert.equal(reduceEncounter(paused, { type: "end" }).stage, "ended");
  const finished = reduceEncounter(named(), { type: "finish" });
  assert.equal(finished.food, ownFood);
  assert.equal(finished.stage, "finished");
  const reset = reduceEncounter(finished, { type: "reset" });
  assert.deepEqual(reset, initialState(finished.run + 1));
  assert.equal(initialState().stage, "warmup"); // The client initializer also runs on reload; no storage hydration.
});

test("public snapshots match contracts exactly and reject unsupported versions/audiences", () => {
  for (const file of ["fish-maggi.json", "fictional-soup-bread.json"]) {
    const contract = readFileSync(new URL(`../../../contracts/v1/fixtures/renderings/${file}`, import.meta.url), "utf8");
    const snapshot = readFileSync(new URL(`../fixtures/public/${file}`, import.meta.url), "utf8");
    assert.deepEqual(JSON.parse(snapshot), JSON.parse(contract));
  }
  assert.throws(() => checkSample({ ...ownPlate, schema_version: "2.0.0" }));
  assert.throws(() => checkSample({ ...ownPlate, publication_state: "approved" }));
});
