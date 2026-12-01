// Writes fixtures.json: stand-in /api/live/* responses for the deck captures, so capture.cjs
// can drive /table-mode with no API key and no paid call.
//
// Nothing here is a Claude output. The dishes are drawn by the app's own authored food library
// (web/src/server/food-art.ts), with forms, colours and positions chosen by hand. The trace
// wording for our pair reuses the paraphrases Claude wrote in the logged 30 November typed run.
// The earlier pairs on the tablecloth are invented for the capture and labelled that way.
//
// Run from the repo root with Node 22 or newer:
//   node --experimental-strip-types presentation/captures/make-fixtures.mts

import { writeFileSync } from "node:fs";
import { drawElements, type FoodElement } from "../../web/src/server/food-art.ts";

type Slot = "A" | "B";
type MotifKey = "pan" | "spoon" | "pot" | "steam" | "leaf" | "cup" | "flame" | "fork";
const el = (component_id: string, form: FoodElement["form"], x: number, y: number, size: number, rotation: number, main: FoodElement["main"], accent: FoodElement["accent"]): FoodElement =>
  ({ component_id, form, x, y, size, rotation, main, accent });

// ---------- Our pair: fried fish in coconut–tomato sauce (left seat), vegetable Maggi (right seat) ----------
const ourComponents = [
  { id: "fish", label: "fried fish", source_slot: "A" as Slot, evidence_quote: "My dad's fried fish" },
  { id: "sauce", label: "coconut and tomato sauce", source_slot: "A" as Slot, evidence_quote: "coconut and tomato sauce" },
  { id: "maggi", label: "Maggi", source_slot: "B" as Slot, evidence_quote: "My mom's vegetable Maggi" },
  { id: "veg", label: "vegetables", source_slot: "B" as Slot, evidence_quote: "she always did" },
];
const composition = {
  status: "ok",
  review_reason: "",
  components: ourComponents,
  origins: [
    { slot: "A", summary: "The left seat's father made fried fish in a coconut and tomato sauce. He went into business but kept cooking for the family." },
    { slot: "B", summary: "The right seat's mother always stirred vegetables into his Maggi, her way of making sure he ate well." },
  ],
  combination_explanation: "A parent's cooking from each side: the father's fish in its sauce beside the mother's vegetable Maggi.",
  shapes: drawElements([
    el("sauce", "curry", 140, 205, 1.35, 0, "tomato_red", "coconut"),
    el("fish", "fish", 140, 200, 1.15, -18, "golden_fried", "toast_brown"),
    el("maggi", "noodles", 262, 198, 1.3, 0, "noodle_yellow", "wheat"),
    el("veg", "diced", 268, 196, 0.9, 20, "carrot_orange", "pea_green"),
  ]),
  collection_search_terms: ["fish", "noodles"],
};

// Paraphrases from the logged 30 November typed run (presentation/captures/README.md, earlier version).
const story = {
  status: "ok",
  review_reason: "",
  traces: [
    { id: "t-a", listener_slot: "B", source_slot: "A", component_id: "fish", wording: "paraphrase",
      text: "A father's cooking wish kept alive beside his business work", explanation: "The right seat was struck that he chose business but still cooked for his family." },
    { id: "t-b", listener_slot: "A", source_slot: "B", component_id: "maggi", wording: "paraphrase",
      text: "Vegetables stirred into Maggi as an everyday way of caring", explanation: "The left seat heard his mother's care in a small daily habit." },
  ],
  motifs: [
    { key: "pan", near_component_id: "fish", source_slot: "A", reason: "Experimenting and cooking for the family" },
    { key: "pot", near_component_id: "maggi", source_slot: "B", reason: "Vegetables stirred into the noodles" },
  ],
};

// ---------- Earlier pairs on the tablecloth: invented for the capture ----------
const earlier: { foods: [string, Slot, FoodElement["form"], FoodElement["main"], FoodElement["accent"]][]; motifs: [MotifKey, Slot][] }[] = [
  { foods: [["dosa", "A", "flatbread", "golden_fried", "toast_brown"], ["dumplings", "B", "dumplings", "cream", "leaf_green"]], motifs: [["flame", "A"], ["steam", "B"]] },
  { foods: [["buttered toast", "A", "bread", "toast_brown", "egg_yolk"], ["chocolate cake", "B", "cake", "chocolate", "berry"]], motifs: [["cup", "A"], ["fork", "B"]] },
  { foods: [["rice", "A", "rice", "rice_white", "cream"], ["dal", "B", "curry", "turmeric", "herb_dark_green"]], motifs: [["spoon", "A"], ["pot", "B"], ["leaf", "B"]] },
  { foods: [["fried egg", "A", "egg", "cream", "egg_yolk"], ["tomato slices", "B", "slices", "tomato_red", "leaf_green"]], motifs: [["pan", "A"], ["leaf", "B"]] },
  { foods: [["chicken soup", "A", "soup", "broth_gold", "carrot_orange"], ["roti", "B", "flatbread", "wheat", "toast_brown"]], motifs: [["steam", "A"], ["flame", "B"]] },
  { foods: [["mango", "A", "fruit", "turmeric", "leaf_green"], ["porridge", "B", "mound", "cream", "berry"]], motifs: [["leaf", "A"], ["spoon", "B"]] },
  { foods: [["fries", "A", "sticks", "golden_fried", "tomato_red"], ["salad", "B", "greens", "leaf_green", "lime"]], motifs: [["fork", "A"], ["cup", "B"]] },
  { foods: [["momos", "A", "dumplings", "cream", "chili_red"], ["noodle soup", "B", "soup", "broth_gold", "noodle_yellow"]], motifs: [["steam", "A"], ["spoon", "B"]] },
  { foods: [["pancakes", "A", "flatbread", "egg_yolk", "berry"], ["paneer", "B", "fillet", "cream", "chili_red"]], motifs: [["pan", "A"], ["pot", "B"]] },
  { foods: [["grilled fish", "A", "fish", "toast_brown", "lime"], ["peas", "B", "diced", "pea_green", "carrot_orange"]], motifs: [["flame", "A"], ["leaf", "B"]] },
  { foods: [["halwa", "A", "mound", "carrot_orange", "cream"], ["tea biscuits", "B", "bread", "wheat", "chocolate"]], motifs: [["cup", "A"], ["spoon", "B"]] },
  { foods: [["curry rice", "A", "rice", "rice_white", "curry_orange"], ["spring rolls", "B", "sticks", "golden_fried", "leaf_green"]], motifs: [["pot", "A"], ["fork", "B"]] },
];
// A day's worth: the twelve pairs above, cycled to 30 plates (the cloth keeps the newest 40 pairs).
const PAIRS = 30;
const start = Date.parse("2026-12-04T15:10:00Z");
const plates = Array.from({ length: PAIRS }, (_, index) => earlier[index % earlier.length]).map((pair, index) => {
  const components = pair.foods.map(([label, slot], i) => ({ id: `c${i}`, label, source_slot: slot }));
  const elements = pair.foods.map(([, slot, form, main, accent], i) => el(`c${i}`, form, slot === "A" ? 145 : 258, 200 + (i % 2 ? 6 : -6), 1.25, (index * 23) % 40 - 20, main, accent));
  return {
    id: `plate-staged-${String(index + 1).padStart(2, "0")}`,
    saved_at: new Date(start - (index + 1) * 9 * 60_000).toISOString(),
    consent: "both_seats_agreed_on_screen",
    components,
    shapes: drawElements(elements),
    origins: [{ slot: "A", summary: "Staged pair for the deck capture." }, { slot: "B", summary: "Staged pair for the deck capture." }],
    combination_explanation: "Staged earlier plate for the deck capture; no visitor made it.",
    traces: [],
    motifs: pair.motifs.map(([key, slot]) => ({ key, near_component_id: "c0", source_slot: slot, reason: "staged" })),
  };
});

const status = {
  claude: true, moma: true, model: "claude-haiku-5-5",
  budget: { limit: 0, spent: 0, reserved: 0, remaining: 0 },
  speech: { configured: false, browser: false, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0, rate_per_minute: 0 } },
  hosted: false,
};

const out = new URL("./fixtures.json", import.meta.url);
writeFileSync(out, JSON.stringify({ status, composition, story, plates }, null, 1));
console.log("wrote", out.pathname, plates.length, "earlier plates");
