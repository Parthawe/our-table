import type { Listening, TableWords } from "./table-words-types.ts";
import { drawElements, type FoodElement } from "../server/food-art.ts";
import { doodleFor } from "../server/symbol-doodles.ts";
import type { Composition, LiveStatus, MotifKey, SavedPlate, Slot, StoryLayer } from "./live-types.ts";
import type { TableBackend } from "./table-backend.ts";
import type { CaptionLang } from "./captions.ts";

// The demo replay at /table-mode?replay=1: one complete test encounter played from authored data, as a
// backup if the live table fails. Nothing here calls Claude, MoMA, speech or the local server, and
// nothing is saved. The memories are the fish/Maggi test memories used in plates.test.ts; the plates
// are drawn with the same food forms the live table uses (drawElements), placed by hand, not by Claude.

export const replayLabel = "Replay of a test encounter";

// The demo lines from the build board's instructions (§4), with the seats swapped as Parth asked on
// December 3: seat A (left, warm) is Parth, who speaks and reads Marathi; seat B (right, cool) is
// Alfonssette, who speaks and reads English. As in the film (Commercial Cut), B tells her meal first,
// then A tells his, and B asks him one question back.
// The stored texts are in English, the language the dish and the cards are written from.
export const replayNames: Record<Slot, string> = { A: "Parth", B: "Alfonssette" };
export const replayTexts = {
  meal_a: "Vegetable Maggi. My mom hid peas and carrots in it so I'd eat something healthy.",
  // The demo's on-camera lines, word for word (Alfonssette, December 4).
  meal_b: "Definitely my dad's fried fish, in tomato and coconut. His dream was to be a chef.",
  listening_a: "That her dad gives his family the dream he never got. I want to be that kind of person.",
  listening_b: "That his mom looked after him without ever saying it. Mine does that too. I never noticed.",
} as const;
// Board scene 04: B asks A one question about the meal, and A answers.
export const replayAskBack = {
  question: "Does she still make it when you go home?",
  answer: "Every time. Here I make it myself. It's never the same.",
} as const;
// Q3, the good news (board scene 06, seats swapped).
export const replayNews = {
  // Parth says it in Marathi on camera: "मी नुकतंच घरी जायचं तिकीट काढलं. आईला अजून माहीत नाही." (draft)
  A: "I just booked a ticket home. My mom doesn't know yet.",
  B: "I just moved into my own apartment. The first thing I cooked there was my dad's fish.",
} as const;

// Captions in the replay: each line is what the listener's card shows, in the listener's language, `at`
// milliseconds into that speaker's turn. No call is made. A's words show on B's side in English; B's
// words show on A's side in Marathi. part "ask"/"answer": the asking back at Q2 (board scene 04),
// played by the replay script between the two meals.
// DRAFT MARATHI, for Parth to check before the demo: the fish line and the good-news line are the
// board's drafts; the question back and the Q4 line were written for this replay.
export const replayLangs: Record<Slot, CaptionLang> = { A: "mr", B: "en" };
export const replayCaptions: { note: "q2" | "q3" | "q4"; speaker: Slot; at: number; text: string; part?: "ask" | "answer" }[] = [
  { note: "q2", speaker: "A", at: 500, text: replayTexts.meal_a },
  { note: "q2", speaker: "B", at: 0, part: "ask", text: "तू घरी जातोस तेव्हा तुझी आई अजूनही ती बनवते का?" }, // draft
  { note: "q2", speaker: "A", at: 0, part: "answer", text: replayAskBack.answer },
  { note: "q2", speaker: "B", at: 500, text: "नक्कीच माझ्या बाबांचा तळलेला मासा, टोमॅटो आणि नारळाच्या रस्स्यात. त्यांचं स्वप्न शेफ होण्याचं होतं." }, // draft from the board's, "Definitely" added
  { note: "q3", speaker: "A", at: 400, text: replayNews.A },
  { note: "q3", speaker: "B", at: 400, text: "मी नुकतीच माझ्या स्वतःच्या घरात राहायला आले. तिथे मी पहिल्यांदा बाबांचा मासा बनवला." }, // board draft
  { note: "q4", speaker: "A", at: 400, text: replayTexts.listening_a },
  { note: "q4", speaker: "B", at: 400, text: "त्याच्या आईने कधी न सांगता त्याची काळजी घेतली. माझी आईसुद्धा तसंच करते. माझ्या कधी लक्षातच आलं नाही." }, // draft
];

// What Claude would return for the replay's answers (storyboard v3): symbols drawn as line doodles
// (here the table's own, so the replay shows the drawings the live table falls back on), the cue line
// after the meal question, and the table's lines once the dish is out.
const doodle = (word: string) => doodleFor(word) ?? "";
const stroke = { home: doodle("home"), hat: doodle("hat"), person: doodle("person"), apartment: doodle("apartment") };
export const replayListening: Record<"q2" | "q3", Listening> = {
  q2: { cue: "You both had someone who cooked.", symbols: [{ seat: "A", word: "home", d: stroke.home }, { seat: "B", word: "chef", d: stroke.hat }] },
  q3: {
    cue: null,
    symbols: [{ seat: "A", word: "someone new", d: stroke.person }, { seat: "B", word: "apartment", d: stroke.apartment }],
  },
};
export const replayWords: TableWords = {
  messages: { A: "They carry your mom's vegetable Maggi now.", B: "They're glad your own kitchen has your dad's fish." },
  signature: "Two stories. One table.",
  bubble: {
    link: "Two family kitchens, so one plate.",
    dish: "Her dad's crisp fish on his Maggi, peas scattered on top.",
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
    { id: "crisp-fish", label: "Crisp fish", source_slot: "B", evidence_quote: "fried fish" },
    { id: "sauce", label: "Coconut–tomato sauce", source_slot: "B", evidence_quote: "tomato and coconut" },
    { id: "maggi", label: "Vegetable Maggi", source_slot: "A", evidence_quote: "Vegetable Maggi" },
    { id: "peas", label: "Peas", source_slot: "A", evidence_quote: "peas and carrots" },
  ],
  origins: [
    { slot: "A", summary: "Parth remembers his mom's vegetable Maggi, with peas and carrots hidden in it so he would eat something healthy." },
    { slot: "B", summary: "Alfonssette remembers her dad's fried fish in tomato and coconut, cooked by a man whose dream was to be a chef." },
  ],
  combination_explanation: "Crisp fish sits on vegetable Maggi over a coconut–tomato sauce, with peas scattered on top: two ways a parent fed someone well. It is an interpretation, not a recipe.",
  shapes: drawElements([
    element("sauce", "curry", 200, 225, 1.9, 0, "tomato_red", "coconut"),
    element("maggi", "noodles", 200, 192, 2, 0, "masala_orange", "curry_orange"),
    element("crisp-fish", "pieces", 200, 200, 1.6, 0, "golden_fried", "dark_crust"),
    element("peas", "peas", 200, 205, 1.9, 0, "pea_green", "herb_dark_green"),
  ]),
  collection_search_terms: ["fish", "noodles"],
};

export const replayStory: StoryLayer = {
  status: "ok",
  review_reason: "",
  traces: [
    { id: "trace-b", listener_slot: "A", source_slot: "B", component_id: "crisp-fish", wording: "paraphrase", text: "He gives his family the dream he never got.",
      explanation: "Parth noticed how her father's wish to be a chef stays alive in the meals he makes for his family." },
    { id: "trace-a", listener_slot: "B", source_slot: "A", component_id: "peas", wording: "paraphrase", text: "Looked after without a word about it.",
      explanation: "Alfonssette noticed that the care was hidden in the food, and saw her own mother in it." },
  ],
  motifs: [
    { key: "pan", near_component_id: "crisp-fish", source_slot: "B", reason: "A frying pan for her dad's fish." },
    { key: "spoon", near_component_id: "maggi", source_slot: "A", reason: "A spoon for the Maggi with vegetables hidden in it." },
    { key: "steam", near_component_id: "sauce", source_slot: "B", reason: "Steam from the tomato and coconut sauce." },
  ],
};

// Earlier test plates for the lanes on the open table. Fictional pairs, drawn the same way and layered
// like the live dishes: a base first, the main on it, garnish last. `foods` lists seat A's food first
// and seat B's second (the traces and motifs use that order); `draw` gives the drawing order.
type EarlierSeed = {
  id: string; name: string; saved_at: string; foods: [string, string, Slot, FoodElement][]; draw: string[]; origins: [string, string];
  combination: string; noticed: [string, string]; motifs: [MotifKey, MotifKey];
};
const earlierSeeds: EarlierSeed[] = [
  { id: "replay-dal-rice", name: "Two Kitchen Dal", saved_at: "2026-12-01T14:05:00.000Z", origins: ["A grandmother's dal on school nights.", "Rice cooked by a flatmate during a first winter away."],
    foods: [["dal", "Yellow dal", "A", element("dal", "curry", 228, 222, 1.35, 0, "turmeric", "chili_red")], ["rice", "Steamed rice", "B", element("rice", "rice", 195, 195, 2.05, 0, "rice_white", "turmeric")], ["pickle", "Lime pickle", "A", element("pickle", "diced", 200, 200, 1.5, 0, "lime", "chili_red")]],
    draw: ["rice", "dal", "pickle"],
    combination: "Dal poured over rice, a weeknight meal from two kitchens.", noticed: ["Dinner was never late, even when everything else was.", "Someone made sure there was enough for two."], motifs: ["pot", "spoon"] },
  { id: "replay-dumplings", name: "Balcony Dumplings", saved_at: "2026-12-01T13:40:00.000Z", origins: ["Folding dumplings with cousins before a new year.", "Greens from a neighbour's balcony garden."],
    foods: [["dumplings", "Dumplings", "A", element("dumplings", "dumplings", 200, 196, 1.45, 0, "cream", "chili_red")], ["greens", "Balcony greens", "B", element("greens", "greens", 200, 200, 2.0, 15, "leaf_green", "pea_green")], ["chili-oil", "Chili oil", "A", element("chili-oil", "curry", 200, 212, 1.3, 0, "chili_red", "turmeric")]],
    draw: ["greens", "chili-oil", "dumplings"],
    combination: "Dumplings resting on greens with chili oil, a crowded table and a quiet balcony.", noticed: ["Everyone's fingers in the same bowl of filling.", "A gift that came over the railing."], motifs: ["steam", "leaf"] },
  { id: "replay-toast-egg", name: "Early Bus Breakfast", saved_at: "2026-12-01T13:10:00.000Z", origins: ["Toast and tea before an early bus.", "A fried egg made by an older brother."],
    foods: [["toast", "Toast", "A", element("toast", "bread", 195, 200, 1.8, -8, "wheat", "toast_brown")], ["egg", "Fried egg", "B", element("egg", "egg", 200, 200, 1.3, 10, "egg_yolk", "dark_crust")], ["tomato", "Grilled tomato", "B", element("tomato", "slices", 242, 262, 0.8, -20, "tomato_red", "cream")]],
    draw: ["toast", "egg", "tomato"],
    combination: "A fried egg on toast, two breakfasts eaten in a hurry.", noticed: ["Leaving the house while it was still dark.", "The first thing he learned to cook was for you."], motifs: ["cup", "pan"] },
  { id: "replay-flatbread", name: "Late Stove Roti", saved_at: "2026-12-01T12:30:00.000Z", origins: ["Rotis puffed over a flame at a holiday home.", "A stew left on the stove for whoever came in late."],
    foods: [["roti", "Roti", "A", element("roti", "flatbread", 178, 182, 1.45, 0, "wheat", "dark_crust")], ["stew", "Stew", "B", element("stew", "curry", 205, 222, 1.85, 0, "curry_orange", "carrot_orange")], ["onion", "Onion rings", "B", element("onion", "slivers", 215, 215, 1.5, 0, "onion_purple", "aubergine")]],
    draw: ["stew", "roti", "onion"],
    combination: "Roti dipped into a stew, both made to wait for someone.", noticed: ["Watching each one puff up like a trick.", "Food that kept warm for whoever needed it."], motifs: ["flame", "pot"] },
  { id: "replay-cake-fruit", name: "Train Birthday", saved_at: "2026-12-01T11:50:00.000Z", origins: ["A birthday cake that collapsed and was eaten anyway.", "Oranges peeled in one long ribbon on a train."],
    foods: [["cake", "Chocolate cake", "A", element("cake", "cake", 180, 195, 1.55, -8, "chocolate", "cream")], ["orange", "Orange slices", "B", element("orange", "slices", 245, 240, 1.05, 10, "carrot_orange", "cream")], ["berries", "Berries", "A", element("berries", "peas", 205, 205, 1.6, 0, "berry", "chocolate")]],
    draw: ["cake", "orange", "berries"],
    combination: "A slice of cake with orange slices beside it, shared on the way somewhere.", noticed: ["Nobody minded that it fell.", "Peeling it in one piece was the whole point."], motifs: ["fork", "cup"] },
  { id: "replay-soup-bread", name: "Long Walk Soup", saved_at: "2026-12-01T11:15:00.000Z", origins: ["Soup from a café near a hospital.", "Bread bought warm at the end of a long walk."],
    foods: [["soup", "Soup", "A", element("soup", "soup", 215, 195, 1.85, 0, "broth_gold", "carrot_orange")], ["bread", "Bread", "B", element("bread", "bread", 150, 245, 1.05, 20, "wheat", "toast_brown")], ["parsley", "Parsley", "A", element("parsley", "herbs", 218, 192, 1.0, 0, "leaf_green", "herb_dark_green")]],
    draw: ["soup", "parsley", "bread"],
    combination: "Soup with bread leaning in for dipping, two meals at the end of something long.", noticed: ["A warm place to sit while waiting.", "The walk made the bread taste better."], motifs: ["steam", "spoon"] },
  { id: "replay-noodles-greens", name: "Night Market Garden", saved_at: "2026-12-01T10:40:00.000Z", origins: ["Noodles from a night market stall after a late shift.", "Herbs picked from a grandfather's window box."],
    foods: [["noodles", "Night-market noodles", "A", element("noodles", "noodles", 200, 198, 2.05, 0, "noodle_yellow", "toast_brown")], ["herbs", "Window-box herbs", "B", element("herbs", "herbs", 200, 200, 1.6, 0, "leaf_green", "herb_dark_green")]],
    draw: ["noodles", "herbs"],
    combination: "Noodles with a handful of herbs, eaten standing up and grown on a sill.", noticed: ["The stall was open when nothing else was.", "He named every plant out loud."], motifs: ["steam", "leaf"] },
  { id: "replay-fillet-rice", name: "Wedding Rice", saved_at: "2026-12-01T10:05:00.000Z", origins: ["Grilled chicken at a cousin's wedding.", "Plain rice an aunt said fixed everything."],
    foods: [["chicken", "Grilled chicken", "A", element("chicken", "fillet", 208, 192, 1.3, -15, "golden_fried", "dark_crust")], ["rice", "Plain rice", "B", element("rice", "rice", 198, 200, 2.05, 0, "rice_white", "cream")]],
    draw: ["rice", "chicken"],
    combination: "Grilled chicken on plain rice, one loud day and one quiet cure.", noticed: ["Everyone dancing between courses.", "She believed in it, so it worked."], motifs: ["flame", "spoon"] },
  { id: "replay-porridge-fruit", name: "Library Porridge", saved_at: "2026-12-01T09:30:00.000Z", origins: ["Porridge stirred by a father before school.", "A pear eaten on the steps of a library."],
    foods: [["porridge", "Porridge", "A", element("porridge", "mound", 200, 200, 2.0, 0, "cream", "toast_brown")], ["pear", "Pear", "B", element("pear", "fruit", 232, 180, 0.95, 12, "lime", "leaf_green")]],
    draw: ["porridge", "pear"],
    combination: "Porridge with a pear set on top, slow mornings and a quiet afternoon.", noticed: ["He stirred it the whole time, never left it.", "Reading and eating at once, alone and happy."], motifs: ["spoon", "leaf"] },
  { id: "replay-fries-tomato", name: "Summer Match Fries", saved_at: "2026-12-01T08:55:00.000Z", origins: ["Fries shared in a car after a football match.", "Tomatoes sliced with salt in a summer garden."],
    foods: [["fries", "Fries", "A", element("fries", "sticks", 185, 185, 1.6, -15, "golden_fried", "toast_brown")], ["tomato", "Salted tomatoes", "B", element("tomato", "slices", 225, 238, 1.3, 0, "tomato_red", "cream")]],
    draw: ["tomato", "fries"],
    combination: "Fries piled on salted tomatoes, two snacks from two summers.", noticed: ["Losing the match didn't matter by the last fry.", "Eating them warm from the sun."], motifs: ["cup", "fork"] },
];

export const replayEarlierPlates: SavedPlate[] = earlierSeeds.map((seed) => ({
  id: seed.id,
  name: seed.name,
  saved_at: seed.saved_at,
  consent: "both_seats_agreed_on_screen",
  components: seed.foods.map(([id, label, source_slot]) => ({ id, label, source_slot })),
  shapes: drawElements(seed.draw.map((id) => seed.foods.find(([food]) => food === id)![3])),
  origins: [{ slot: "A", summary: seed.origins[0] }, { slot: "B", summary: seed.origins[1] }],
  combination_explanation: seed.combination,
  traces: (["A", "B"] as const).map((source, i) => ({
    id: `${seed.id}-trace-${source}`, listener_slot: source === "A" ? "B" : "A", source_slot: source,
    component_id: seed.foods[i][0], wording: "paraphrase" as const, text: seed.noticed[i], explanation: "",
  })),
  motifs: seed.motifs.map((key, i) => ({ key, near_component_id: seed.foods[i][0], source_slot: (i === 0 ? "A" : "B") as Slot, reason: "" })),
}));

const replayStatus: LiveStatus = {
  claude: true, moma: false, model: "replay", hosted: false, saves: false,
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
