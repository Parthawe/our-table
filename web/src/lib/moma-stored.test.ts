import test from "node:test";
import assert from "node:assert/strict";
import snapshot from "../fixtures/public/moma-snapshot.json" with { type: "json" };
import type { MomaSnapshot } from "./live-types.ts";
import { moodLine, storedWork, workKind } from "./moma-stored.ts";
import { replayComposition } from "./replay.ts";

const works = (snapshot as MomaSnapshot).works;

test("the replay keeps Mouth of a Fish with its stored line", () => {
  const work = storedWork(works, replayComposition.collection_search_terms, replayComposition.mood ?? [], { keepLines: true });
  assert.equal(work?.title, "Mouth of a Fish");
  assert.equal(work?.match, "claude");
  assert.equal(work?.connection, "Like the crisp fish on your plate, this photograph looks closely at a fish.");
});

test("another plate sharing a stored term gets a plain title match, not the replay's line", () => {
  const work = storedWork(works, ["dal", "tomato"], ["family"]);
  assert.equal(work?.title, "Heinz Tomato Ketchup Box [Prototype]");
  assert.equal(work?.match, "title");
  assert.equal(work?.connection, "Its title shares “tomato” with your plate.");
});

test("with no shared term, the stored work is chosen by mood", () => {
  assert.equal(storedWork(works, ["dal"], ["longing", "the sea"])?.title, "Mouth of a Fish");
  assert.equal(storedWork(works, ["dal"], ["being cooked for"])?.title, "Made With Love: Noodles");
  const fallback = storedWork(works, [], ["celebration"]);
  assert.equal(fallback?.title, "Made With Love: Noodles", "no stored work carries celebration, so the default");
  assert.equal(fallback?.match, "mood");
  assert.equal(fallback?.connection, "For two stories of celebration, a drawing called Made With Love: Noodles.");
  assert.equal(storedWork([], [], ["family"]), null);
});

test("the kind of work comes from the catalogue entry only", () => {
  assert.equal(workKind({ classification: "Architecture", medium: "Digital drawing" }), "drawing");
  assert.equal(workKind({ classification: "Photograph", medium: "Gelatin silver print" }), "photograph");
  assert.equal(workKind({ classification: "Design", medium: "Plastic" }), "work");
  assert.equal(moodLine("", { title: "Table", classification: "Print", medium: "" }), "Set beside your two stories, a print called Table.");
});
