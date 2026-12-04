import type { SavedPlate } from "./live-types.ts";

// Scene 12 of the build board (v44): the plates from the other pairs, read from one side. This file
// holds what the scene needs that isn't drawing: the board's sample plates, where each plate lies on
// the 1440 × 900 stage (or the 900 × 1440 one, standing tall), and the order they're laid out in.

export type ShelfItem = {
  key: string;
  name: string;
  // The name in the pair's other language, only when they had one.
  name2?: string;
  // A painted plate in web/public/table, when there is one; otherwise the dish is drawn.
  art?: string;
  // The saved plate, when there is one (the board's newer samples have only a name and a picture).
  plate?: SavedPlate;
  ours?: boolean;
};

// The board's eleven sample plates, in its order, with its names. The second-language names are the
// board's placeholders (only Pe'je Maggi's is real). Fictional pairs, labelled as examples on screen.
export const BOARD_SAMPLES: { art: string; name: string; name2?: string }[] = [
  { art: "ot_plate_other_01_two-kitchen-dal", name: "Two Kitchen Dal", name2: "दो रसोई की दाल" },
  { art: "ot_plate_other_02_balcony-dumplings", name: "Balcony Dumplings", name2: "阳台饺子" },
  { art: "ot_plate_other_03_early-bus-breakfast", name: "Early Bus Breakfast" },
  { art: "ot_plate_other_04_late-stove-roti", name: "Late Stove Roti" },
  { art: "ot_plate_other_05_train-birthday", name: "Train Birthday", name2: "Aniversário no trem" },
  { art: "ot_plate_other_06_long-walk-soup", name: "Long Walk Soup", name2: "Suppe vom langen Weg" },
  { art: "ot_plate_other_07_night-market-garden", name: "Night Market Garden" },
  { art: "ot_plate_other_08_sunday-sancocho", name: "Sunday Sancocho", name2: "Sancocho de domingo" },
  { art: "ot_plate_other_09_rooftop-rice", name: "Rooftop Rice" },
  { art: "ot_plate_other_10_grandmas-plantains", name: "Grandma’s Plantains", name2: "Les bananes de mamie" },
  { art: "ot_plate_other_11_midnight-chai", name: "Midnight Chai", name2: "مع منتصف الليل شاي" },
];

// The replay's dish and its Marathi name, from the board.
const KNOWN_SECOND_NAMES: Record<string, string> = { "pe'je maggi": "पे’जे मॅगी" };

const plain = (name: string) => name.trim().toLowerCase().replace(/[‘’`]/g, "'");
export const paintedFor = (name?: string) => name ? BOARD_SAMPLES.find((item) => plain(item.name) === plain(name))?.art : undefined;
export const secondNameFor = (name: string) => KNOWN_SECOND_NAMES[plain(name)] ?? BOARD_SAMPLES.find((item) => plain(item.name) === plain(name))?.name2;

// The replay's and the online copy's example plates (lib/replay.ts) have ids starting "replay-"; a plate
// kept during the replay is "replay-this-pair-…" and counts as a real one.
export const isSample = (plate: SavedPlate) => plate.id.startsWith("replay-") && !plate.id.startsWith("replay-this-pair");

// Where "ours" goes among the others: the board puts it ninth, after other_08.
export const OURS_AT = 8;

// The plates in the order they're laid out, the oldest first and new pairs at the far end. `plates`
// comes newest first (as the table keeps it). Where the examples are on the table, the board's eleven
// stand in for them, each with its saved story when the example has one.
export function shelfOrder(plates: SavedPlate[], ours: { name: string } | null): ShelfItem[] {
  const samples = plates.filter(isSample);
  const real = plates.filter((plate) => !isSample(plate)).reverse().map((plate): ShelfItem => ({
    key: plate.id, name: plate.name || "An earlier dish", name2: plate.name ? secondNameFor(plate.name) : undefined, art: paintedFor(plate.name), plate,
  }));
  const board: ShelfItem[] = samples.length ? BOARD_SAMPLES.map((item) => ({
    key: item.art, name: item.name, name2: item.name2, art: item.art, plate: samples.find((plate) => plate.name && plain(plate.name) === plain(item.name)),
  })) : [];
  const others = [...board, ...real];
  if (!ours) return others;
  const name = ours.name.trim() || "Your dish";
  const item: ShelfItem = { key: "ours", name, name2: secondNameFor(name), ours: true };
  const at = Math.min(OURS_AT, others.length);
  return [...others.slice(0, at), item, ...others.slice(at)];
}

export type Spot = [x: number, y: number, rot: number];

// The board's positions on the wide stage, in its asset order; the last two lie off the right edge.
export const WIDE_SPOTS: Spot[] = [
  [120, 330, -6], [355, 250, 5], [1010, 320, -4], [1290, 270, 7], [700, 470, 4], [215, 700, -7],
  [485, 690, 3], [780, 735, -5], [1080, 660, 6], [1370, 640, -3], [1560, 330, 5], [1660, 680, -6],
];
// Standing tall (900 × 1440): the same plates in four loose rows under the banner, still running off
// the right edge.
export const TALL_SPOTS: Spot[] = [
  [150, 400, -6], [445, 370, 5], [740, 420, -4], [1010, 390, 7], [295, 680, 4], [590, 700, -7],
  [880, 660, 3], [150, 975, -5], [450, 960, 6], [750, 1000, -3], [300, 1260, 5], [610, 1250, -6],
];
const TILTS = [4, -5, 6, -3, 5, -6, 3, -4];

// A plate's spot. Past the board's twelve, the rows carry on to the right.
export function spotFor(index: number, tall: boolean): Spot {
  const spots = tall ? TALL_SPOTS : WIDE_SPOTS;
  if (index < spots.length) return spots[index];
  const j = index - spots.length;
  const tilt = TILTS[j % TILTS.length];
  if (tall) {
    const row = j % 4, col = Math.floor(j / 4);
    return [1300 + col * 300 + (row % 2) * 60, [400, 680, 975, 1260][row], tilt];
  }
  const row = j % 2, col = Math.floor(j / 2);
  return [1900 + col * 290 + row * 130, row ? 690 : 320, tilt];
}

// How far the plates may scroll left: until the last plate is fully in view, with a margin.
export function scrollRange(count: number, tall: boolean) {
  const width = tall ? 900 : 1440;
  let right = 0;
  for (let i = 0; i < count; i += 1) right = Math.max(right, spotFor(i, tall)[0] + 125 + 40);
  return Math.max(0, right - width);
}

// "3 December 2026", in English, from an ISO time.
export function dayOf(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

// The lines the painted symbols stand for (the instructions file, section 3.2). Drafts: Alfonssette
// and Parth replace any that isn't true.
export const SYMBOL_LINES: Record<string, string> = {
  "ot_symbol_fonsi_chef-hat": "His dream was to be a chef. He never got the restaurant, so the kitchen at home became it.",
  "ot_symbol_fonsi_domino": "In the south, after the fish, the men play dominoes on the porch until it's dark.",
  "ot_symbol_fonsi_key": "The first night in my own apartment I didn't unpack. I cooked.",
  "ot_symbol_fonsi_microphone": "I helped my mom start a podcast. She records it at the kitchen table.",
  "ot_symbol_fonsi_cocoa-pod": "I'm making a film about cocoa farms back home. The farmers feed you before they talk to you.",
  "ot_symbol_parth_school-bag": "The Maggi was always after school. Bag on the floor, bowl on the table, ten minutes.",
  "ot_symbol_parth_lunchbox": "She packed the same steel box every day. I only noticed the vegetables once I had to cook for myself.",
  "ot_symbol_parth_envelope": "When the sprint email came I read it twice. I didn't expect to make something this personal with a stranger.",
  "ot_symbol_parth_train-ticket": "Every time I go home she makes it the first night. I still keep the ticket from the last trip.",
  "ot_symbol_parth_sketchbook": "I draw the things I can't explain. This table started as a sketch of two plates.",
};
// The three the board's opened card shows for the replay's dish.
export const BOARD_CARD_SYMBOLS = ["ot_symbol_fonsi_chef-hat", "ot_symbol_parth_lunchbox", "ot_symbol_parth_train-ticket"];

// The replay's kept line on its opened card, from the board: English (with the board's italic phrase),
// then the Marathi draft, for Parth to check.
export const REPLAY_KEPT = {
  en: ["Crisp fish in coconut-tomato sauce over vegetable Maggi. What they kept: ", "that a kitchen can be the restaurant someone never got", ", and that hidden vegetables are a kind of love."] as const,
  mr: "नारळ-टोमॅटोच्या रश्श्यात तळलेला मासा, भाज्यांच्या मॅगीवर. त्यांनी जपलेलं: स्वयंपाकघर हे कुणाला कधी न मिळालेलं रेस्टॉरंट असू शकतं, आणि लपवलेल्या भाज्या हे एक प्रकारचं प्रेम आहे.",
};

// The first sentence, to keep a card's kept line short.
export const firstSentence = (text: string) => (text.trim().split(/(?<=[.!?])\s+/)[0] ?? "").trim();
