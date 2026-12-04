import test from "node:test";
import assert from "node:assert/strict";
import { acceptPicks, cleanComposition, cleanMood, cleanSearches, cleanStoryLayer, pickPool, quotedIn, titlePicks } from "./checks.ts";
import type { RawComposition, RawStory, SearchResult } from "./checks.ts";
import type { MomaCandidate } from "./moma.ts";
import { workKind } from "../lib/moma-media.ts";

// Invented test memories. No real participant words.
const mealA = "My grandmother fried small fish on Sundays, and the kitchen smelled of mustard oil.";
const mealB = "After exams we ate Maggi noodles from one steel pot, standing at the stove.";
const listeningA = "The steel pot, because everyone ate from the same one.";
const listeningB = "I kept thinking about the mustard oil smell in her kitchen.";

function shape(component_id: string, extra: Partial<RawComposition["shapes"][number]> = {}) {
  return { component_id, d: "M 100 100 C 120 80 140 80 160 100 Z", fill: "#c96f4a", stroke: "#3b3027", stroke_width: 2, opacity: 1, ...extra };
}

function composition(overrides: Partial<RawComposition> = {}): RawComposition {
  return {
    status: "ok",
    review_reason: "",
    components: [
      { id: "fried-fish", label: " Fried fish ", source_slot: "A", evidence_quote: "fried  small FISH" },
      { id: "maggi", label: "Maggi noodles", source_slot: "B", evidence_quote: "Maggi noodles" },
    ],
    origins: [{ slot: "B", summary: " Seat B ate noodles after exams. " }, { slot: "A", summary: "Seat A remembers Sunday fish." }],
    combination_explanation: " Fish beside noodles. ",
    shapes: [...Array.from({ length: 5 }, () => shape("fried-fish")), ...Array.from({ length: 5 }, () => shape("maggi"))],
    collection_search_terms: ["Fish", "noodles", "pot!", "a"],
    mood: ["Family", "being cooked for"],
    ...overrides,
  };
}

// ---------- Evidence ----------

test("evidence must be an exact phrase; only case, curly quotes and whitespace are normalized", () => {
  assert.ok(quotedIn("FRIED small\n fish", mealA));
  assert.ok(quotedIn("grandmother’s", "my grandmother's pan"));
  assert.ok(quotedIn("on Sundays,", mealA));
  assert.ok(!quotedIn("fried fish", mealA), "words skipped in between");
  assert.ok(!quotedIn("fried small fishes", mealA));
  assert.ok(!quotedIn("fryed small fish", mealA), "no spelling correction");
  assert.ok(!quotedIn("a", mealA), "too short");
  assert.ok(!quotedIn("   ", mealA));
});

test("evidence can't start or end inside a word", () => {
  assert.ok(!quotedIn("rice", "The price was low."));
  assert.ok(quotedIn("ate", "we ate later"));
  assert.ok(!quotedIn("ate", "we skated later"));
  assert.ok(!quotedIn("ish", "small fish"));
  assert.ok(!quotedIn("fis", "small fish"));
  assert.ok(quotedIn("rice", "The price was low, and the rice was hot."), "a later whole-word match still counts");
  assert.ok(quotedIn("fish,", "fish, rice"));
});

// ---------- Composition ----------

test("a grounded composition passes through cleaned", () => {
  const plate = cleanComposition(composition(), mealA, mealB);
  assert.equal(plate.status, "ok");
  assert.equal(plate.review_reason, "");
  assert.deepEqual(plate.components.map((item) => item.label), ["Fried fish", "Maggi noodles"]);
  assert.deepEqual(plate.origins, [{ slot: "A", summary: "Seat A remembers Sunday fish." }, { slot: "B", summary: "Seat B ate noodles after exams." }]);
  assert.equal(plate.combination_explanation, "Fish beside noodles.");
  assert.deepEqual(plate.collection_search_terms, ["fish", "noodles"]);
  assert.deepEqual(plate.mood, ["family", "being cooked for"]);
  assert.equal(plate.shapes.length, 10);
});

test("mood words are lowercased, deduplicated, at most three words each and three in all", () => {
  assert.deepEqual(cleanMood([" Homecoming ", "the  Sea", "warmth.", "homecoming", "a", "love & loss", "x2", "being cooked for by a parent", "comfort", "longing"]),
    ["homecoming", "the sea", "warmth"]);
  assert.deepEqual(cleanMood(["family", 3, null, "celebration"]), ["family", "celebration"]);
  assert.deepEqual(cleanMood(undefined), []);
  assert.deepEqual(cleanComposition(composition({ mood: undefined as unknown as string[] }), mealA, mealB).mood, [], "a plate from before mood existed");
});

test("a component whose evidence isn't in its own seat's memory is dropped", () => {
  const plate = cleanComposition(composition({
    components: [
      { id: "fried-fish", label: "Fried fish", source_slot: "A", evidence_quote: "fried small fish" },
      { id: "maggi", label: "Maggi", source_slot: "B", evidence_quote: "Maggi noodles" },
      // Quoted from seat A's memory but attributed to seat B.
      { id: "mustard", label: "Mustard oil", source_slot: "B", evidence_quote: "mustard oil" },
      { id: "biryani", label: "Biryani", source_slot: "A", evidence_quote: "biryani" },
    ],
  }), mealA, mealB);
  assert.deepEqual(plate.components.map((item) => item.id), ["fried-fish", "maggi"]);
});

test("invalid SVG paths, colours and unknown component ids are dropped; numbers are clamped", () => {
  const good = composition().shapes;
  const plate = cleanComposition(composition({
    shapes: [
      ...good,
      shape("fried-fish", { d: "M 0 0 L 10 10 <script>" }),
      shape("fried-fish", { d: "M0 0 url(#x)" }),
      shape("fried-fish", { d: "M 0 0 " + "L 1 1 ".repeat(600) }),
      shape("fried-fish", { fill: "red" }),
      shape("fried-fish", { fill: "#fff" }),
      shape("fried-fish", { stroke: "url(#g)" }),
      shape("fried-fish", { fill: "#c96f4a;filter:blur(2px)" }),
      shape("biryani"),
      shape("fried-fish", { fill: "none", stroke_width: 40, opacity: 0 }),
      shape("maggi", { stroke_width: Number.NaN, opacity: 7 }),
    ],
  }), mealA, mealB);
  assert.equal(plate.shapes.length, 12);
  assert.deepEqual(plate.shapes.slice(10).map(({ stroke_width, opacity }) => [stroke_width, opacity]), [[8, 0.05], [0, 1]]);
});

test("the plate needs review when a seat has no grounded food", () => {
  const plate = cleanComposition(composition({
    components: [
      { id: "fried-fish", label: "Fried fish", source_slot: "A", evidence_quote: "fried small fish" },
      { id: "ramen", label: "Ramen", source_slot: "B", evidence_quote: "ramen" },
    ],
  }), mealA, mealB);
  assert.equal(plate.status, "needs_review");
  assert.equal(plate.review_reason, "The plate needs a food grounded in each person's memory.");
  assert.ok(plate.shapes.every((item) => item.component_id === "fried-fish"));
});

test("a sparse illustration needs review, and Claude's own review reason is kept", () => {
  const sparse = cleanComposition(composition({ shapes: [shape("maggi"), shape("fried-fish")] }), mealA, mealB);
  assert.equal(sparse.status, "needs_review");
  assert.match(sparse.review_reason, /too sparse/);
  const declined = cleanComposition(composition({ status: "needs_review", review_reason: " Seat B named no food. ", shapes: [] }), mealA, mealB);
  assert.deepEqual([declined.status, declined.review_reason], ["needs_review", "Seat B named no food."]);
  const silent = cleanComposition(composition({ status: "needs_review", review_reason: "" }), mealA, mealB);
  assert.equal(silent.review_reason, "The composition needs review.");
});

test("both named foods must also have visible drawing shapes", () => {
  const plate = cleanComposition(composition({ shapes: Array.from({ length: 12 }, () => shape("fried-fish")) }), mealA, mealB);
  assert.equal(plate.status, "needs_review");
  assert.match(plate.review_reason, /visible food from each/);
});

test("component ids must be slugs and appear once", () => {
  const plate = cleanComposition(composition({
    components: [
      { id: "fried-fish", label: "Fried fish", source_slot: "A", evidence_quote: "fried small fish" },
      { id: "fried-fish", label: "Mustard oil", source_slot: "A", evidence_quote: "mustard oil" },
      { id: "Bad Id", label: "Fish", source_slot: "A", evidence_quote: "small fish" },
      { id: "empty", label: "  ", source_slot: "A", evidence_quote: "small fish" },
      { id: "maggi", label: "Maggi", source_slot: "B", evidence_quote: "Maggi" },
    ],
  }), mealA, mealB);
  assert.deepEqual(plate.components.map((item) => `${item.id}:${item.label}`), ["fried-fish:Fried fish", "maggi:Maggi"]);
});

test("capping at five foods never pushes out the only food from one seat", () => {
  const seatA = ["fried", "small", "fish", "mustard", "oil", "sundays"].map((word, index) => (
    { id: `a-${index}`, label: word, source_slot: "A" as const, evidence_quote: word }));
  const plate = cleanComposition(composition({
    components: [...seatA, { id: "maggi", label: "Maggi", source_slot: "B", evidence_quote: "Maggi" }],
    shapes: [...Array.from({ length: 8 }, () => shape("a-0")), shape("maggi")],
  }), mealA, mealB);
  assert.deepEqual(plate.components.map((item) => item.id), ["a-0", "a-1", "a-2", "a-3", "maggi"]);
  assert.equal(plate.status, "ok");
  assert.equal(plate.shapes.length, 9);
});

// ---------- Story layer ----------

const components = [
  { id: "fried-fish", label: "Fried fish", source_slot: "A" as const },
  { id: "maggi", label: "Maggi noodles", source_slot: "B" as const },
];
const storyInput = { mealA, mealB, listeningA, listeningB, components };

function story(overrides: Partial<RawStory> = {}): RawStory {
  return {
    status: "ok",
    review_reason: "",
    traces: [
      { id: "x", listener_slot: "A", source_slot: "A", component_id: "maggi", wording: "quotation", text: "everyone ate from the same one", explanation: "Seat A liked the shared pot." },
      { id: "y", listener_slot: "B", source_slot: "B", component_id: "fried-fish", wording: "paraphrase", text: "Mustard oil in the kitchen", explanation: " The smell stayed with seat B. " },
    ],
    motifs: [{ key: "pot", near_component_id: "maggi", source_slot: "B", evidence_quote: "one steel pot", reason: "The shared pot." }],
    ...overrides,
  };
}

test("a grounded story layer passes; seats are fixed by the server, not by Claude", () => {
  const layer = cleanStoryLayer(story(), storyInput);
  assert.equal(layer.status, "ok");
  assert.deepEqual(layer.traces.map((trace) => [trace.id, trace.listener_slot, trace.source_slot, trace.component_id, trace.wording]), [
    ["trace-a", "A", "B", "maggi", "quotation"],
    ["trace-b", "B", "A", "fried-fish", "paraphrase"],
  ]);
  assert.equal(layer.traces[1].explanation, "The smell stayed with seat B.");
  assert.deepEqual(layer.motifs, [{ key: "pot", near_component_id: "maggi", source_slot: "B", reason: "The shared pot." }]);
});

test("a quotation that isn't in the listener's own words is demoted to paraphrase", () => {
  const traces = story().traces;
  const layer = cleanStoryLayer(story({
    traces: [
      // Words from seat B's memory, not from listener A's response.
      { ...traces[0], text: "standing at the stove" },
      { ...traces[1], wording: "quotation", text: "the mustard oil smell" },
    ],
  }), storyInput);
  assert.deepEqual(layer.traces.map((trace) => trace.wording), ["paraphrase", "quotation"]);
  assert.equal(layer.traces[0].text, "standing at the stove");
});

test("a trace can only sit on the storyteller's food, never the listener's own", () => {
  const traces = story().traces;
  const layer = cleanStoryLayer(story({ traces: [{ ...traces[0], component_id: "fried-fish" }, { ...traces[1], component_id: "made-up" }] }), storyInput);
  assert.deepEqual(layer.traces.map((trace) => trace.component_id), ["", ""]);
});

test("motif evidence belongs to its claimed speaker and cannot span separate turns", () => {
  const motif = story().motifs[0];
  const layer = cleanStoryLayer(story({ motifs: [
    { ...motif, source_slot: "A", evidence_quote: "one steel pot" },
    { ...motif, source_slot: "A", evidence_quote: "mustard oil. The steel pot" },
    motif,
  ] }), storyInput);
  assert.equal(layer.motifs.length, 1);
  assert.equal(layer.motifs[0].source_slot, "B");
});

test("a motif without spoken evidence is dropped, and at most three survive", () => {
  const motif = story().motifs[0];
  const layer = cleanStoryLayer(story({
    motifs: [
      { ...motif, key: "flame", evidence_quote: "open fire" },
      { ...motif, key: "steam", source_slot: "A", evidence_quote: "SMELLED of mustard" },
      { ...motif, key: "leaf", evidence_quote: "" },
      { ...motif, key: "pan", source_slot: "A", near_component_id: "nowhere", evidence_quote: "fried small fish" },
      motif,
      { ...motif, key: "spoon", evidence_quote: "same one" },
    ],
  }), storyInput);
  assert.deepEqual(layer.motifs.map((item) => [item.key, item.near_component_id]), [["steam", "maggi"], ["pan", ""], ["pot", "maggi"]]);
});

test("a missing or empty trace makes the story layer need review", () => {
  const traces = story().traces;
  const missing = cleanStoryLayer(story({ traces: [traces[0]] }), storyInput);
  assert.deepEqual([missing.status, missing.review_reason, missing.traces.length], ["needs_review", "A listening trace is missing.", 1]);
  const empty = cleanStoryLayer(story({ traces: [traces[0], { ...traces[1], text: "   " }] }), storyInput);
  assert.equal(empty.status, "needs_review");
  assert.equal(empty.traces.length, 1);
});

// ---------- MoMA picks ----------

function work(objectNumber: string, classification: string, thumbnail: string | null = null, extra: Partial<MomaCandidate> = {}): MomaCandidate {
  return {
    objectNumber, title: `Work ${objectNumber}`, artist: "", date: "", medium: "", classification, creditLine: "", onView: false, thumbnail,
    url: `https://www.moma.org/collection/works/${objectNumber.replace(/\D/g, "")}`, kind: workKind({ classification, medium: "" }), year: null, description: "", ...extra,
  };
}
const plateFoods = [{ id: "fish", label: "Fried fish" }, { id: "sauce", label: "Coconut sauce" }];

test("search terms are cleaned, deduplicated and linked only to known foods", () => {
  assert.deepEqual(cleanSearches([
    { term: " Fish ", component_id: "fish" }, { term: "fish", component_id: "sauce" }, { term: "tomato", component_id: "ghost" },
    { term: "x", component_id: "fish" }, { term: "pot<script>", component_id: "" },
  ], plateFoods), [{ term: "fish", component_id: "fish" }, { term: "tomato", component_id: "" }]);
});

test("title picks take turns across foods, not across search terms", () => {
  const results: SearchResult[] = [
    { search: { term: "tomato", component_id: "sauce" }, works: [work("T1", "Print"), work("T2", "Print")] },
    { search: { term: "coconut", component_id: "sauce" }, works: [work("C1", "Print")] },
    { search: { term: "fish", component_id: "fish" }, works: [work("F1", "Print"), work("F2", "Print")] },
  ];
  const picks = titlePicks(results, plateFoods, 4);
  assert.deepEqual(picks.map((item) => item.objectNumber), ["T1", "F1", "C1", "F2"]);
  assert.equal(picks[0].connection, "Its title contains “tomato”, which links it to the coconut sauce on your plate.");
  assert.equal(picks[1].linked_component_id, "fish");
});

test("title picks never repeat a work found by two searches", () => {
  const shared = work("S1", "Photograph");
  const picks = titlePicks([
    { search: { term: "fish", component_id: "fish" }, works: [shared, work("F1", "Photograph")] },
    { search: { term: "pot", component_id: "" }, works: [shared] },
  ], plateFoods);
  assert.deepEqual(picks.map((item) => [item.objectNumber, item.term]), [["S1", "fish"], ["F1", "fish"]]);
  assert.equal(picks[0].connection, "Its title contains “fish”, which links it to the fried fish on your plate.");
});

test("title picks prefer a classification not yet shown, keeping search order otherwise", () => {
  const picks = titlePicks([
    { search: { term: "fish", component_id: "fish" }, works: [work("F1", "Print"), work("F2", "Print"), work("F3", "Photograph")] },
    { search: { term: "tomato", component_id: "sauce" }, works: [work("T1", "Print"), work("T2", "Drawing")] },
  ], plateFoods);
  assert.deepEqual(picks.map((item) => item.objectNumber), ["F1", "T2", "F3", "T1", "F2"]);
  assert.ok(picks.every((item) => item.match === "title"));
});

test("title picks stop at the limit", () => {
  const many = Array.from({ length: 10 }, (_, index) => work(`F${index}`, "Print"));
  assert.equal(titlePicks([{ search: { term: "fish", component_id: "fish" }, works: many }], plateFoods).length, 4, "four rounds for one food");
  assert.equal(titlePicks([
    { search: { term: "fish", component_id: "fish" }, works: many },
    { search: { term: "pot", component_id: "" }, works: many.map((item) => ({ ...item, objectNumber: `P${item.objectNumber}` })) },
  ], plateFoods).length, 6);
});

test("Claude's picks must come from the candidates it was shown, once each, at most four", () => {
  const results: SearchResult[] = [
    { search: { term: "fish", component_id: "fish" }, works: Array.from({ length: 10 }, (_, index) => work(`F${index}`, "Print")) },
    { search: { term: "pot", component_id: "" }, works: [work("F0", "Print"), work("P1", "Print")] },
  ];
  const pool = pickPool(results);
  assert.deepEqual([...pool.keys()], ["F0", "F1", "F2", "F3", "F4", "F5", "F6", "F7", "P1"], "eight per search, first search wins");
  const picks = acceptPicks({
    picks: [
      { object_number: "F9", linked_component_id: "fish", connection: "Not shown to Claude." },
      { object_number: "P1", linked_component_id: "ghost", connection: "  A pot in the title. " },
      { object_number: "P1", linked_component_id: "fish", connection: "Again." },
      { object_number: "F0", linked_component_id: "fish", connection: "Fish." },
      { object_number: "F1", linked_component_id: "fish", connection: "Fish." },
      { object_number: "F2", linked_component_id: "fish", connection: "Fish." },
      { object_number: "F3", linked_component_id: "fish", connection: "Fish." },
    ],
  }, pool, plateFoods);
  assert.deepEqual(picks.map((item) => [item.objectNumber, item.term, item.linked_component_id, item.match]), [
    ["P1", "pot", "", "claude"], ["F0", "fish", "fish", "claude"], ["F1", "fish", "fish", "claude"], ["F2", "fish", "fish", "claude"],
  ]);
  assert.equal(picks[0].connection, "A pot in the title.");
});

test("the pool Claude sees takes each kind of work in turn, so a film or a book isn't crowded out by prints", () => {
  const prints = Array.from({ length: 9 }, (_, index) => work(`P${index}`, "Print"));
  const pool = pickPool([{ search: { term: "kitchen", component_id: "" }, works: [
    ...prints, work("V1", "Video"), work("B1", "Illustrated Book"), work("S1", "Audio"), work("F1", "Film"),
  ] }]);
  assert.deepEqual([...pool.keys()], ["P0", "V1", "B1", "S1", "P1", "F1", "P2", "P3"]);
  assert.deepEqual([...pool.values()].map(({ work: item }) => item.kind), ["print", "video", "book", "sound work", "print", "film", "print", "print"]);
});

test("picks carry the kind and year to the browser, never the catalogue description", () => {
  const entry = work("V1", "Video", null, { year: 1998, description: "Catalogue text for Claude only." });
  const pool = pickPool([{ search: { term: "kitchen", component_id: "" }, works: [entry] }]);
  const [pick] = acceptPicks({ picks: [{ object_number: "V1", linked_component_id: "", connection: "For the left seat's aunt: a 1998 video." }] }, pool, plateFoods);
  assert.equal(pick.kind, "video");
  assert.equal(pick.year, 1998);
  assert.ok(!("description" in pick));
  const [title] = titlePicks([{ search: { term: "kitchen", component_id: "" }, works: [entry] }], plateFoods);
  assert.ok(!("description" in title));
  assert.equal(title.kind, "video");
});

test("title picks from the mood or broad fallback are marked as linked by feeling, not food", () => {
  const results: SearchResult[] = [{ search: { term: "the sea", component_id: "fish" }, works: [{ ...work("S1", "Photograph"), title: "By the Sea" }] }];
  const [mood] = titlePicks(results, plateFoods, 3, "mood");
  assert.deepEqual([mood.match, mood.term, mood.linked_component_id], ["mood", "the sea", ""]);
  assert.equal(mood.connection, "For two stories of the sea, a photograph called By the Sea.");
  const [broad] = titlePicks(results, plateFoods, 3, "broad");
  assert.equal(broad.connection, "Set beside your two stories, a photograph called By the Sea.");
});

test("Claude's mood picks are marked mood and never point at one food", () => {
  const pool = pickPool([{ search: { term: "family", component_id: "" }, works: [work("M1", "Print")] }]);
  const picks = acceptPicks({ picks: [{ object_number: "M1", linked_component_id: "fish", connection: "A print of a family, for two stories of being cooked for." }] }, pool, plateFoods, "mood");
  assert.deepEqual(picks.map((item) => [item.objectNumber, item.match, item.linked_component_id, item.term]), [["M1", "mood", "", "family"]]);
});

test("a pick carries scene 11's links and Marathi, trimmed to the board's lengths, or none when a part is missing", () => {
  const pool = pickPool([{ search: { term: "kitchen", component_id: "" }, works: [work("V1", "Video"), work("V2", "Video")] }]);
  const link = (label: string) => ({ detailInWork: "kitchen, in its name", detailInStory: "her father's Sunday stove", label });
  const [full, bare] = acceptPicks({ picks: [
    { object_number: "V1", linked_component_id: "", connection: "For the left seat's aunt: a 1998 video.",
      linkA: link("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen"), linkB: link("A kitchen like his mother's"),
      why: "Two kitchens, one table.", mr: { title: "स्वयंपाकघर", labelA: "अ", labelB: "ब", why: "दोन स्वयंपाकघरं." } },
    { object_number: "V2", linked_component_id: "", connection: "Plain.", linkA: link(""), linkB: link("x"), why: "y", mr: { title: "", labelA: "", labelB: "", why: "" } },
  ] }, pool, plateFoods);
  assert.equal(full.linkA?.label, "one two three four five six seven eight nine ten eleven twelve thirteen");
  assert.equal(full.linkB?.label, "A kitchen like his mother's");
  assert.equal(full.why, "Two kitchens, one table.");
  assert.deepEqual(full.mr, { title: "स्वयंपाकघर", labelA: "अ", labelB: "ब", why: "दोन स्वयंपाकघरं." });
  assert.equal(bare.linkA, undefined, "an empty label means no arrows");
  assert.equal(bare.mr, undefined);
  assert.equal(bare.connection, "Plain.");
});
