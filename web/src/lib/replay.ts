import type { Listening, TableWords } from "./table-words-types.ts";
import { drawElements, type FoodElement } from "../server/food-art.ts";
import type { Composition, LiveStatus, MotifKey, SavedPlate, Slot, StoryLayer } from "./live-types.ts";
import type { TableBackend } from "./table-backend.ts";

// The demo replay at /table-mode?replay=1: one complete test encounter played from authored data, as a
// backup if the live table fails. Nothing here calls Claude, MoMA, speech or the local server, and
// nothing is saved. The memories are the fish/Maggi test memories used in plates.test.ts; the plates
// are drawn with the same food forms the live table uses (drawElements), placed by hand, not by Claude.

export const replayLabel = "Replay of a test encounter";

export const replayTexts = {
  meal_a: "My dad fried the fish whole on Sundays and let me pick the crispy tail. He always wanted to be a chef, so every week the sauce was a little different. Coconut, tomato, whatever was left.",
  meal_b: "Mum made vegetable Maggi when I was sick and stirred in peas. She'd sit on the edge of the bed until I finished the bowl.",
  listening_a: "The peas. That she made something so ordinary and still stayed until you finished it. That's what looking after someone is.",
  listening_b: "That he never stopped trying new sauces. He didn't get to be a chef, but you were his restaurant every Sunday.",
} as const;
// Q3, the good news, for the face-to-face table only (storyboard v3 draws symbols from it).
export const replayNews = {
  A: "I finally got my bike fixed and rode it to the park by the river this morning.",
  B: "My sister called from the airport. She's moving back, and her cat is coming on the plane too.",
} as const;

// What Claude would return for the replay's answers (storyboard v3): symbols drawn as one pen stroke,
// the cue line after the meal question, and the table's lines once the dish is out.
const stroke = {
  bed: "M10 40 L10 75 L10 62 L90 62 L90 75 L90 50 Q70 44 50 50 L30 50 Q18 44 14 52",
  bike: "M25 68 L45 68 L60 42 L40 42 L25 68 L10 68 Q10 53 25 53 Q40 53 40 68 Q40 83 25 83 Q10 83 10 68 M75 53 Q90 53 90 68 Q90 83 75 83 Q60 83 60 68 Q60 53 75 53 L75 68 L60 42 L56 32 L66 32",
  tree: "M50 92 L50 58 Q24 62 30 42 Q30 18 50 22 Q72 18 70 42 Q76 62 50 58",
  river: "M5 55 Q20 40 35 55 Q50 70 65 55 Q80 40 95 55",
  plane: "M10 55 L45 50 L60 20 L68 22 L60 50 L90 45 Q97 50 90 55 L60 58 L68 85 L60 87 L45 60 L10 55",
  cat: "M30 85 Q24 55 35 45 L30 24 L45 37 Q55 34 62 37 L72 24 L68 45 Q80 55 72 85 Q55 92 30 85",
};
export const replayListening: Record<"q2" | "q3", Listening> = {
  q2: { cue: "You both had someone who cooked.", symbols: [{ seat: "B", word: "bed", d: stroke.bed }] },
  q3: {
    cue: null,
    symbols: [
      { seat: "A", word: "bike", d: stroke.bike }, { seat: "A", word: "park", d: stroke.tree }, { seat: "A", word: "river", d: stroke.river },
      { seat: "B", word: "plane", d: stroke.plane }, { seat: "B", word: "cat", d: stroke.cat },
    ],
  },
};
export const replayWords: TableWords = {
  messages: { A: "They carry your dad's Sunday sauces now.", B: "They're glad your sister is coming home." },
  signature: "Two stories. One table.",
  bubble: {
    link: "Two family kitchens, so one plate.",
    dish: "His crisp fish on her Maggi, peas scattered on top.",
    why: "One plate, because you listened to each other.",
  },
  ingredients: "Crisp fish · coconut-tomato sauce · vegetable Maggi · peas",
};

const element = (component_id: string, form: FoodElement["form"], x: number, y: number, size: number, rotation: number,
  main: FoodElement["main"], accent: FoodElement["accent"]): FoodElement => ({ component_id, form, x, y, size, rotation, main, accent });

export const replayComposition: Composition = {
  status: "ok",
  review_reason: "",
  components: [
    { id: "crisp-fish", label: "Crisp fish", source_slot: "A", evidence_quote: "fried the fish whole" },
    { id: "sauce", label: "Coconut–tomato sauce", source_slot: "A", evidence_quote: "Coconut, tomato" },
    { id: "maggi", label: "Vegetable Maggi", source_slot: "B", evidence_quote: "vegetable Maggi" },
    { id: "peas", label: "Peas", source_slot: "B", evidence_quote: "stirred in peas" },
  ],
  origins: [
    { slot: "A", summary: "The left seat remembers a father who fried fish whole on Sundays and changed the sauce every week, still cooking like the chef he wanted to be." },
    { slot: "B", summary: "The right seat remembers a mother's vegetable Maggi with peas, made on sick days, and her staying until the bowl was empty." },
  ],
  combination_explanation: "Vegetable Maggi sits beside crisp fish in a coconut–tomato sauce, with peas scattered between them: two ways a parent fed someone well. It is an interpretation, not a recipe.",
  shapes: drawElements([
    element("sauce", "curry", 245, 235, 1.25, 10, "tomato_red", "coconut"),
    element("maggi", "noodles", 140, 175, 1.2, -15, "noodle_yellow", "golden_fried"),
    element("crisp-fish", "fish", 255, 205, 1.15, -25, "golden_fried", "toast_brown"),
    element("peas", "diced", 150, 285, 0.8, 0, "pea_green", "herb_dark_green"),
  ]),
  collection_search_terms: ["fish", "noodles"],
};

export const replayStory: StoryLayer = {
  status: "ok",
  review_reason: "",
  traces: [
    { id: "trace-b", listener_slot: "A", source_slot: "B", component_id: "peas", wording: "paraphrase", text: "Something ordinary, and she stayed until it was finished.",
      explanation: "The left seat noticed that the care was in the staying as much as in the food." },
    { id: "trace-a", listener_slot: "B", source_slot: "A", component_id: "crisp-fish", wording: "paraphrase", text: "Every Sunday, his own small restaurant.",
      explanation: "The right seat noticed how the father's wish to cook stayed alive in the meals he made for his family." },
  ],
  motifs: [
    { key: "pan", near_component_id: "crisp-fish", source_slot: "A", reason: "A frying pan for the Sunday fish." },
    { key: "spoon", near_component_id: "maggi", source_slot: "B", reason: "A spoon for the bowl finished on a sick day." },
    { key: "steam", near_component_id: "sauce", source_slot: "A", reason: "Steam from a sauce that changed every week." },
  ],
};

// Earlier test plates for the lanes on the open table. Fictional pairs, drawn the same way.
type EarlierSeed = {
  id: string; name: string; saved_at: string; foods: [string, string, Slot, FoodElement][]; origins: [string, string];
  combination: string; noticed: [string, string]; motifs: [MotifKey, MotifKey];
};
const earlierSeeds: EarlierSeed[] = [
  { id: "replay-dal-rice", name: "Two Kitchen Dal", saved_at: "2026-12-01T14:05:00.000Z", origins: ["A grandmother's dal on school nights.", "Rice cooked by a flatmate during a first winter away."],
    foods: [["dal", "Yellow dal", "A", element("dal", "curry", 240, 210, 1.3, 0, "turmeric", "chili_red")], ["rice", "Steamed rice", "B", element("rice", "rice", 150, 190, 1.2, 0, "rice_white", "cream")], ["pickle", "Lime pickle", "A", element("pickle", "diced", 205, 275, 0.7, 0, "lime", "chili_red")]],
    combination: "Dal poured beside rice, a weeknight meal from two kitchens.", noticed: ["Dinner was never late, even when everything else was.", "Someone made sure there was enough for two."], motifs: ["pot", "spoon"] },
  { id: "replay-dumplings", name: "Balcony Dumplings", saved_at: "2026-12-01T13:40:00.000Z", origins: ["Folding dumplings with cousins before a new year.", "Greens from a neighbour's balcony garden."],
    foods: [["dumplings", "Dumplings", "A", element("dumplings", "dumplings", 200, 180, 1.2, 0, "cream", "soy_brown")], ["greens", "Balcony greens", "B", element("greens", "greens", 200, 270, 1.0, 20, "leaf_green", "herb_dark_green")], ["chili-oil", "Chili oil", "A", element("chili-oil", "curry", 125, 215, 0.75, 0, "chili_red", "soy_brown")]],
    combination: "Dumplings resting on greens, a crowded table and a quiet balcony.", noticed: ["Everyone's fingers in the same bowl of filling.", "A gift that came over the railing."], motifs: ["steam", "leaf"] },
  { id: "replay-toast-egg", name: "Early Bus Breakfast", saved_at: "2026-12-01T13:10:00.000Z", origins: ["Toast and tea before an early bus.", "A fried egg made by an older brother."],
    foods: [["toast", "Toast", "A", element("toast", "bread", 150, 200, 1.2, -10, "toast_brown", "wheat")], ["egg", "Fried egg", "B", element("egg", "egg", 255, 205, 1.2, 0, "coconut", "egg_yolk")], ["tomato", "Grilled tomato", "B", element("tomato", "slices", 205, 285, 0.8, 0, "tomato_red", "cream")]],
    combination: "Toast and a fried egg, two breakfasts eaten in a hurry.", noticed: ["Leaving the house while it was still dark.", "The first thing he learned to cook was for you."], motifs: ["cup", "pan"] },
  { id: "replay-flatbread", name: "Late Stove Roti", saved_at: "2026-12-01T12:30:00.000Z", origins: ["Rotis puffed over a flame at a holiday home.", "A stew left on the stove for whoever came in late."],
    foods: [["roti", "Roti", "A", element("roti", "flatbread", 140, 200, 1.25, 0, "wheat", "toast_brown")], ["stew", "Stew", "B", element("stew", "curry", 255, 215, 1.2, 0, "curry_orange", "carrot_orange")], ["onion", "Onion rings", "B", element("onion", "slices", 205, 120, 0.7, 0, "cream", "aubergine")]],
    combination: "Flatbread beside a stew, both made to wait for someone.", noticed: ["Watching each one puff up like a trick.", "Food that kept warm for whoever needed it."], motifs: ["flame", "pot"] },
  { id: "replay-cake-fruit", name: "Train Birthday", saved_at: "2026-12-01T11:50:00.000Z", origins: ["A birthday cake that collapsed and was eaten anyway.", "Oranges peeled in one long ribbon on a train."],
    foods: [["cake", "Chocolate cake", "A", element("cake", "cake", 160, 200, 1.2, -8, "chocolate", "berry")], ["orange", "Orange slices", "B", element("orange", "slices", 255, 210, 1.0, 0, "carrot_orange", "cream")], ["berries", "Berries", "A", element("berries", "diced", 205, 280, 0.75, 0, "berry", "chocolate")]],
    combination: "A slice of cake and orange slices, shared on the way somewhere.", noticed: ["Nobody minded that it fell.", "Peeling it in one piece was the whole point."], motifs: ["fork", "cup"] },
  { id: "replay-soup-bread", name: "Long Walk Soup", saved_at: "2026-12-01T11:15:00.000Z", origins: ["Soup from a café near a hospital.", "Bread bought warm at the end of a long walk."],
    foods: [["soup", "Soup", "A", element("soup", "soup", 235, 205, 1.3, 0, "broth_gold", "carrot_orange")], ["bread", "Bread", "B", element("bread", "bread", 130, 215, 1.0, 15, "wheat", "toast_brown")], ["parsley", "Parsley", "A", element("parsley", "greens", 240, 130, 0.6, 30, "herb_dark_green", "leaf_green")]],
    combination: "Soup with bread for dipping, two meals at the end of something long.", noticed: ["A warm place to sit while waiting.", "The walk made the bread taste better."], motifs: ["steam", "spoon"] },
  { id: "replay-noodles-greens", name: "Night Market Garden", saved_at: "2026-12-01T10:40:00.000Z", origins: ["Noodles from a night market stall after a late shift.", "Herbs picked from a grandfather's window box."],
    foods: [["noodles", "Night-market noodles", "A", element("noodles", "noodles", 170, 195, 1.25, 10, "noodle_yellow", "soy_brown")], ["herbs", "Window-box herbs", "B", element("herbs", "greens", 265, 225, 0.95, -20, "herb_dark_green", "leaf_green")]],
    combination: "Noodles with a handful of herbs, eaten standing up and grown on a sill.", noticed: ["The stall was open when nothing else was.", "He named every plant out loud."], motifs: ["steam", "leaf"] },
  { id: "replay-fillet-rice", name: "Wedding Rice", saved_at: "2026-12-01T10:05:00.000Z", origins: ["Grilled chicken at a cousin's wedding.", "Plain rice an aunt said fixed everything."],
    foods: [["chicken", "Grilled chicken", "A", element("chicken", "fillet", 250, 195, 1.2, -15, "golden_fried", "dark_crust")], ["rice", "Plain rice", "B", element("rice", "rice", 150, 215, 1.15, 0, "rice_white", "cream")]],
    combination: "Grilled chicken beside plain rice, one loud day and one quiet cure.", noticed: ["Everyone dancing between courses.", "She believed in it, so it worked."], motifs: ["flame", "spoon"] },
  { id: "replay-porridge-fruit", name: "Library Porridge", saved_at: "2026-12-01T09:30:00.000Z", origins: ["Porridge stirred by a father before school.", "A pear eaten on the steps of a library."],
    foods: [["porridge", "Porridge", "A", element("porridge", "mound", 175, 205, 1.3, 0, "cream", "wheat")], ["pear", "Pear", "B", element("pear", "fruit", 270, 200, 0.9, 12, "lime", "leaf_green")]],
    combination: "Porridge and a pear, slow mornings and a quiet afternoon.", noticed: ["He stirred it the whole time, never left it.", "Reading and eating at once, alone and happy."], motifs: ["spoon", "leaf"] },
  { id: "replay-fries-tomato", name: "Summer Match Fries", saved_at: "2026-12-01T08:55:00.000Z", origins: ["Fries shared in a car after a football match.", "Tomatoes sliced with salt in a summer garden."],
    foods: [["fries", "Fries", "A", element("fries", "sticks", 165, 200, 1.15, -20, "golden_fried", "toast_brown")], ["tomato", "Salted tomatoes", "B", element("tomato", "slices", 260, 215, 1.0, 0, "tomato_red", "cream")]],
    combination: "Fries and salted tomatoes, two snacks from two summers.", noticed: ["Losing the match didn't matter by the last fry.", "Eating them warm from the sun."], motifs: ["cup", "fork"] },
];

export const replayEarlierPlates: SavedPlate[] = earlierSeeds.map((seed) => ({
  id: seed.id,
  name: seed.name,
  saved_at: seed.saved_at,
  consent: "both_seats_agreed_on_screen",
  components: seed.foods.map(([id, label, source_slot]) => ({ id, label, source_slot })),
  shapes: drawElements(seed.foods.map(([, , , art]) => art)),
  origins: [{ slot: "A", summary: seed.origins[0] }, { slot: "B", summary: seed.origins[1] }],
  combination_explanation: seed.combination,
  traces: (["A", "B"] as const).map((source, i) => ({
    id: `${seed.id}-trace-${source}`, listener_slot: source === "A" ? "B" : "A", source_slot: source,
    component_id: seed.foods[i][0], wording: "paraphrase" as const, text: seed.noticed[i], explanation: "",
  })),
  motifs: seed.motifs.map((key, i) => ({ key, near_component_id: seed.foods[i][0], source_slot: (i === 0 ? "A" : "B") as Slot, reason: "" })),
}));

const replayStatus: LiveStatus = {
  claude: true, moma: false, model: "replay", hosted: false,
  budget: { limit: 0, spent: 0, reserved: 0, remaining: 0 },
  speech: { configured: false, browser: false, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0, rate_per_minute: 0 } },
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// A fresh in-memory table per page load. "Saving" adds the plate to this list only, so the cloth
// can show the new pair's drawings; a reload forgets it.
export function createReplayBackend(): TableBackend {
  const plates = [...replayEarlierPlates];
  let kept = 0; // each "Watch again" keeps another copy, so every saved plate needs its own id
  return {
    kind: "replay",
    status: async () => replayStatus,
    compose: async () => { await wait(1200); return replayComposition; },
    story: async () => { await wait(1500); return replayStory; },
    listen: async ({ note }) => { await wait(900); return replayListening[note]; },
    words: async () => { await wait(1100); return replayWords; },
    savePlate: async ({ plate }) => {
      await wait(400);
      const saved: SavedPlate = { ...plate, id: `replay-this-pair-${(kept += 1)}`, saved_at: new Date().toISOString(), consent: "both_seats_agreed_on_screen",
        traces: plate.traces.map((trace) => ({ ...trace, wording: "paraphrase" as const })) };
      plates.unshift(saved);
      return { plate: saved };
    },
    listPlates: async () => [...plates],
    keep: async () => null,
  };
}

// The order and pacing of the replay, in milliseconds. Kept here so the test can check it covers
// every stage of the encounter.
export const replayTiming = {
  warmup: 5500, notice: 6500, typeStart: 1200, perChar: 38, typedHold: 2600, goodnews: 6500,
  waitingHold: 3000, reveal: 5000, noteOpen: 6000, naming: 5500, shareQuestion: 6000, trayFirst: 3500, traySecond: 4500, close: 6000,
  // The gap between the left seat's tap and the right seat's on each shared step (D33).
  secondTap: 2200,
} as const;
export const replayStages = ["warmup", "notice", "meal_a", "meal_b", "goodnews", "listening_a", "listening_b", "waiting", "reveal", "naming", "complete"] as const;
