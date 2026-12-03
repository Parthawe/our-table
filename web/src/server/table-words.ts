import { z } from "zod";
import type { Slot } from "../lib/live-types.ts";
import type { Listening, TableSymbol, TableWords } from "../lib/table-words-types.ts";
import { doodleFor } from "./symbol-doodles.ts";
import { said, sameWord } from "../lib/symbol-words.ts";

// Storyboard v3 (Alfonssette, December 2): the words the face-to-face table says beyond the dish.
// Two calls. "Listening" runs as each spoken question ends: the symbols (a small one-line doodle of a
// concrete thing from each person's story) and, after the meal question, the cue line. "Words" runs
// once the dish is painted: a message on each seat's plate, the three lines of the speech bubbles and
// the ingredients line. Everything here checks what Claude returned before the table shows it.

export const SIGNATURE = "Two stories. One table.";
export const FALLBACK_MESSAGE = "Someone listened. That counts.";
export const CUE_FALLBACK = "You both shared a meal.";

// ---- Symbols -------------------------------------------------------------------------------------

export const listeningSchema = z.object({
  cue: z.string().describe("Only for the meal question: what the two stories have in common, 4 to 6 words, starting \"You both\". Empty otherwise."),
  symbols: z.array(z.object({
    seat: z.enum(["A", "B"]).describe("Whose story the word came from"),
    word: z.string().describe("The noun exactly as that person said it"),
    path: z.string().describe("A line drawing of the thing: an SVG path in a 100 by 100 box using M, L, Q and Z, one to three strokes, at most 20 commands, no fill"),
  })).describe("Up to four per seat, in the order they were said"),
});
export type RawListening = z.infer<typeof listeningSchema>;

// Food, dishes, ingredients and kitchens are never symbols: the dish is the food's place on the table.
const FOOD = /\b(food|meal|dish|dinner|lunch|breakfast|kitchen|stove|oven|pan|pot|plate|bowl|cup|spoon|fork|knife|rice|noodles?|maggi|soup|curry|dal|bread|roti|cake|fish|chicken|egg|meat|sauce|fruit|apple|orange|lime|lemon|coconut|tomato|peas?|vegetables?|spice|masala|tea|coffee|milk|sugar|salt)\b/i;
const PATH = /^[MLHVCSQTAZmlhvcsqtaz0-9\s,.\-]+$/;

export function cleanPath(path: string) {
  const d = path.trim();
  if (!d || d.length > 900 || !PATH.test(d) || !/^[Mm]/.test(d)) return null;
  // A line drawing: asked for as one stroke, accepted with up to three pen lifts and 24 commands.
  if ((d.match(/[Mm]/g) ?? []).length > 3) return null;
  if ((d.match(/[LHVCSQTAZlhvcsqtaz]/g) ?? []).length > 24) return null;
  // Every number stays near the 100 by 100 box.
  const numbers = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number);
  if (!numbers.length || numbers.some((value) => !Number.isFinite(value) || value < -10 || value > 110)) return null;
  return d;
}

export function cleanListening(raw: RawListening, note: "q2" | "q3", texts: Record<Slot, string>): Listening {
  const symbols: TableSymbol[] = [];
  for (const item of raw.symbols) {
    const word = item.word.trim().toLowerCase().slice(0, 24);
    // Claude's own drawing when it passes; otherwise the table's drawing of the same word, if it has one.
    const own = cleanPath(item.path);
    const d = own ?? doodleFor(word);
    if (!d || !word || FOOD.test(word) || !said(word, texts[item.seat])) continue;
    if (symbols.filter((symbol) => symbol.seat === item.seat).length >= 4) continue;
    // Each thing once per seat: "leaf" after "leaves" is the same thing, and the table's own drawing
    // isn't repeated for a second word it stands for (the coast after the beach).
    if (symbols.some((symbol) => symbol.seat === item.seat && ((!own && symbol.d === d) || sameWord(symbol.word, word)))) continue;
    symbols.push({ seat: item.seat, word, d });
  }
  const cue = raw.cue.trim().replace(/\s+/g, " ");
  const words = cue.split(" ").length;
  const goodCue = note === "q2" && /^you both\b/i.test(cue) && words >= 3 && words <= 8 && !/["“”]/.test(cue);
  return { cue: note === "q2" ? (goodCue ? (cue.endsWith(".") ? cue : `${cue}.`) : CUE_FALLBACK) : null, symbols };
}

// ---- Plate messages, bubbles and the ingredients line --------------------------------------------

export const wordsSchema = z.object({
  messages: z.object({
    A: z.string().describe("The line on the left seat's plate, to that person, 6 to 9 words"),
    B: z.string().describe("The line on the right seat's plate, to that person, 6 to 9 words"),
  }),
  bubble: z.object({
    link: z.string().describe("What joins the two stories, at most 7 words, ending \"so one plate.\""),
    dish: z.string().describe("The dish: one person's food in or on the other's, with one texture word and one position word"),
    why: z.string().describe("\"One plate, because you …\" with what they did for each other"),
  }),
  ingredients: z.string().describe("The foods on the plate, joined by \" · \""),
});
export type RawWords = z.infer<typeof wordsSchema>;

// Words the messages never use (ai.md): no keeping, taking, learning or remembering, no strangers.
const BANNED = /\b(keep|keeps|kept|take|takes|took|learn|learns|learned|learnt|remember|remembers|remembered|stranger|strangers|best|greatest|most)\b|\?|!/i;
const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const tidy = (text: string, max: number) => text.trim().replace(/\s+/g, " ").replace(/["“”]/g, "").slice(0, max);

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function cleanWords(raw: RawWords, foods: string[]): TableWords {
  const message = (text: string) => {
    const line = tidy(text, 90);
    return line && !BANNED.test(line) && wordCount(line) >= 4 && wordCount(line) <= 11 ? line : FALLBACK_MESSAGE;
  };
  let messages = { A: message(raw.messages.A), B: message(raw.messages.B) };
  // Never the same line twice.
  if (messages.A === messages.B && messages.A !== FALLBACK_MESSAGE) messages = { A: messages.A, B: FALLBACK_MESSAGE };
  const link = tidy(raw.bubble.link, 60);
  const dish = tidy(raw.bubble.dish, 110);
  const why = tidy(raw.bubble.why, 90);
  const ingredients = tidy(raw.ingredients, 120);
  return {
    messages,
    signature: SIGNATURE,
    bubble: {
      link: link && wordCount(link) <= 9 ? link : "Two stories, so one plate.",
      dish: dish || foods.join(" with "),
      why: /^one plate, because you\b/i.test(why) ? why : "One plate, because you listened to each other.",
    },
    // Sentence case, as on the storyboard: "Crisp fish · coconut-tomato sauce · masala noodles".
    ingredients: capitalise(ingredients || foods.join(" · ")),
  };
}
