import { z } from "zod";
import { motifKeys } from "../lib/live-types.ts";
import type { CollectionSearch, Composition, MomaWork, PlateShape, Slot, StoryLayer } from "../lib/live-types.ts";
import type { MomaCandidate } from "./moma.ts";
import { drawElements, foodColourKeys, foodFormKeys } from "./food-art.ts";
import { said } from "../lib/symbol-words.ts";
import { unkindName } from "../lib/table-manners.ts";
import { moodLine } from "../lib/moma-stored.ts";

// Pure checks applied to Claude's structured output. No network, no ledger:
// everything here can be tested offline.

const slot = z.enum(["A", "B"]);

// ---------- Exact evidence ----------

// Case, curly quotes, and whitespace are normalized; nothing else.
export const normalizeText = (value: string) => value.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();

const wordChar = /[\p{L}\p{N}]/u;

// True when the quote appears in the source as a contiguous phrase that doesn't
// start or end in the middle of a word ("rice" is not evidence in "price").
export function quotedIn(quote: string, source: string) {
  if (quote.trim().length < 2) return false;
  const needle = normalizeText(quote);
  const haystack = normalizeText(source);
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + 1)) {
    const end = at + needle.length;
    const cutsStart = at > 0 && wordChar.test(needle[0]) && wordChar.test(haystack[at - 1]);
    const cutsEnd = end < haystack.length && wordChar.test(needle[needle.length - 1]) && wordChar.test(haystack[end]);
    if (!cutsStart && !cutsEnd) return true;
  }
  return false;
}

// ---------- Composition ----------

export const compositionSchema = z.object({
  status: z.enum(["ok", "needs_review"]),
  review_reason: z.string().describe("Empty when ok. Otherwise one sentence on what's missing or contradictory."),
  components: z.array(z.object({
    id: z.string().describe("Short lowercase slug, e.g. crisp-fish"),
    label: z.string().describe("The food as the speaker named it, 1–4 words"),
    source_slot: slot,
    evidence_quote: z.string().describe("An exact, contiguous phrase copied from that seat's meal memory that names or describes this food"),
  })).describe("2 to 5 foods. Each seat must contribute at least one."),
  origins: z.array(z.object({ slot, summary: z.string().describe("Third-person paraphrase of that seat's memory, at most 25 words") })),
  combination_explanation: z.string().describe("At most 30 words: how both memories share this one plate. This is your interpretation."),
  shapes: z.array(z.object({
    component_id: z.string(),
    d: z.string().describe("SVG path data using absolute or relative M L H V C S Q T A Z commands only"),
    fill: z.string().describe("#rrggbb or none"),
    stroke: z.string().describe("#rrggbb or none"),
    stroke_width: z.number(),
    opacity: z.number(),
  })).describe("40 to 140 shapes drawn back to front"),
  collection_search_terms: z.array(z.string()).describe("3 to 5 short English search terms (one or two words) for MoMA artwork titles, most promising first. Mix a food on the dish with details that could link to art: the dish's colours, or an object, place, plant, animal or act from the two stories, e.g. fish, coconut, garden, leaves, beach, still life, red. Only things said in the stories or visible on the dish."),
  mood: z.array(z.string()).describe("2 or 3 short words for the feeling the two stories share, as the people might name it, e.g. homecoming, warmth, the sea, family, celebration, comfort, longing. Only feelings the stories show."),
});
export type RawComposition = z.infer<typeof compositionSchema>;

// What Claude returns now: the same plate, but drawn by choosing authored food forms instead of
// writing SVG paths. drawElements turns the choices into shapes; cleanComposition then checks them.
export const plateSchema = compositionSchema.omit({ shapes: true }).extend({
  elements: z.array(z.object({
    component_id: z.string(),
    form: z.enum(foodFormKeys as [string, ...string[]]).describe("The drawn form closest to this food: a base, a main or a garnish"),
    x: z.number().describe("Centre x on the 400 by 400 plate; the plate's centre is 200. Bases and mains sit within 40 of the centre."),
    y: z.number().describe("Centre y on the 400 by 400 plate; the plate's centre is 200. A sauce under a base sits about 25 lower."),
    size: z.number().describe("0.4 to 2.4. Base 2.1 to 2.3; sauce under a base 1.9 to 2; main 1.4 to 1.8; scattered garnish 1.6 to 2 (how widely it scatters); a single wheel 0.5 to 0.7"),
    rotation: z.number().describe("Degrees, -180 to 180. Usually 0; turn a single piece, fish or egg to taste."),
    main: z.enum(foodColourKeys as [string, ...string[]]).describe("The food's own colour"),
    accent: z.enum(foodColourKeys as [string, ...string[]]).describe("The detail colour: darker strands, crisp skin, rind, char spots, specks"),
  })).describe("3 to 5 elements drawn back to front: the base first, then the main on it, then garnish. Every component needs at least one element."),
  name: z.string().describe("The dish's name: 2 to 4 words in title case, from what the two people said (a place, a person or a moment from their stories, plus a food), e.g. Sunday Fish Maggi. No quotation marks."),
});
export type RawPlate = z.infer<typeof plateSchema>;

export function cleanPlate(raw: RawPlate, mealA: string, mealB: string): Composition {
  const { elements, ...rest } = raw;
  const shapes = drawElements(elements as Parameters<typeof drawElements>[0]);
  return cleanComposition({ ...rest, shapes }, mealA, mealB);
}

const pathPattern = /^[MmLlHhVvCcSsQqTtAaZz0-9\s,.\-eE]+$/;
const colorPattern = /^(#[0-9a-fA-F]{6}|none)$/;

// Keep at most `limit` foods in their original order, but never drop a seat's
// first grounded food to make room: the both-seats check runs after this.
export function capPerSeat<T extends { source_slot: Slot }>(items: T[], limit: number): T[] {
  if (items.length <= limit) return items;
  const keep = new Set<T>();
  for (const seat of ["A", "B"] as const) {
    const first = items.find((item) => item.source_slot === seat);
    if (first) keep.add(first);
  }
  for (const item of items) if (keep.size < limit) keep.add(item);
  return items.filter((item) => keep.has(item));
}

// A composition without a name (an older shape, or a test) gets the plain one from its foods.
export function cleanComposition(raw: RawComposition & { name?: string }, mealA: string, mealB: string): Composition {
  const sources: Record<Slot, string> = { A: mealA, B: mealB };
  const grounded = raw.components
    .filter((item, index, all) => /^[a-z0-9-]{1,40}$/.test(item.id) && all.findIndex((other) => other.id === item.id) === index &&
      item.label.trim() && quotedIn(item.evidence_quote, sources[item.source_slot]));
  const components = capPerSeat(grounded, 5).map((item) => ({ ...item, label: item.label.trim().slice(0, 40) }));
  const ids = new Set(components.map((item) => item.id));
  const shapes: PlateShape[] = raw.shapes
    .filter((shape) => ids.has(shape.component_id) && shape.d.length <= 3000 && pathPattern.test(shape.d) &&
      colorPattern.test(shape.fill) && colorPattern.test(shape.stroke))
    .slice(0, 160)
    .map((shape) => ({ ...shape, stroke_width: clamp(shape.stroke_width, 0, 8), opacity: clamp(shape.opacity, 0.05, 1) }));

  const bothSeats = (["A", "B"] as const).every((seat) => components.some((item) => item.source_slot === seat));
  let status = raw.status;
  let review = raw.review_reason.trim();
  if (status === "ok" && !bothSeats) { status = "needs_review"; review = "The plate needs a food grounded in each person's memory."; }
  if (status === "ok" && shapes.length < 8) { status = "needs_review"; review = "The illustration came back too sparse to show both foods."; }
  const drawnSeats = new Set(shapes.filter((shape) => shape.fill !== "none" || (shape.stroke !== "none" && shape.stroke_width > 0))
    .map((shape) => components.find((component) => component.id === shape.component_id)?.source_slot));
  if (status === "ok" && !(["A", "B"] as const).every((seat) => drawnSeats.has(seat))) {
    status = "needs_review"; review = "The illustration needs a visible food from each person's memory.";
  }

  return {
    status,
    review_reason: status === "ok" ? "" : review || "The composition needs review.",
    name: cleanDishName(raw.name ?? "", components, mealA, mealB),
    components,
    origins: (["A", "B"] as const).map((seat) => ({ slot: seat, summary: raw.origins.find((item) => item.slot === seat)?.summary.trim() ?? "" })),
    combination_explanation: raw.combination_explanation.trim(),
    shapes,
    collection_search_terms: raw.collection_search_terms.map((term) => term.trim().toLowerCase()).filter((term) => /^[a-z][a-z' -]{1,24}$/.test(term)).slice(0, 5),
    mood: cleanMood(raw.mood),
  };
}

// The feeling words search MoMA when no food on the plate links to a work: lowercase, one to three
// words each, no repeats, at most three. Anything else (digits, symbols, long phrases) is dropped.
export function cleanMood(mood: unknown): string[] {
  if (!Array.isArray(mood)) return [];
  return mood.flatMap((word) => typeof word === "string" ? [word.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!,;]+$/, "")] : [])
    .filter((word, index, all) => /^[a-z][a-z' -]{1,24}$/.test(word) && word.split(" ").length <= 3 && all.indexOf(word) === index)
    .slice(0, 3);
}

// ---------- The dish's name ----------
// Claude names the dish from the conversation; the pair no longer type one (Parth, December 3). A name
// is 2 to 4 words, every one of them said by the pair or part of a food on the plate (a joining word
// aside), and kind enough to leave on the table. Anything else gets a plain name from the two foods.

const NAME_JOINS = new Set(["a", "and", "at", "by", "for", "in", "of", "on", "the", "with"]);
const DISH_NAME_MAX = 40; // what a saved plate's name may hold
const isJoin = (word: string) => NAME_JOINS.has(word.toLowerCase());
const titleCase = (words: string[]) =>
  words.map((word, i) => i > 0 && isJoin(word) ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1)).join(" ");
const nameWords = (text: string) => text.replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/[^\p{L}\p{N}' -]/gu, " ").split(/\s+/)
  .map((word) => word.replace(/^['-]+|['-]+$/g, "")).filter(Boolean);

// The first food each person brought, joined: "Crisp Fish and Vegetable Maggi".
export function plainDishName(components: { label: string; source_slot: Slot }[]) {
  const [a, b] = (["A", "B"] as const).map((seat) => nameWords(components.find((item) => item.source_slot === seat)?.label ?? ""));
  if (!a.length || !b.length) return "";
  const full = titleCase([...a, "and", ...b]);
  const name = full.length <= DISH_NAME_MAX ? full : titleCase([a[a.length - 1], "and", b[b.length - 1]]);
  return name.length <= DISH_NAME_MAX && !unkindName(name) ? name : "";
}

export function cleanDishName(raw: string, components: { label: string; source_slot: Slot }[], mealA: string, mealB: string) {
  const words = nameWords(raw);
  const heard = [mealA, mealB, ...components.map((item) => item.label)].join("\n");
  const grounded = words.length >= 2 && words.length <= 4 && words.some((word) => !isJoin(word)) &&
    words.every((word) => isJoin(word) || said(word, heard));
  const name = grounded ? titleCase(words) : "";
  return name && name.length <= DISH_NAME_MAX && !unkindName(name) ? name : plainDishName(components);
}

// ---------- Story layer ----------

export const storySchema = z.object({
  status: z.enum(["ok", "needs_review"]),
  review_reason: z.string(),
  traces: z.array(z.object({
    id: z.string(),
    listener_slot: slot,
    source_slot: slot.describe("Whose meal memory the listener responded to: always the other seat"),
    component_id: z.string().describe("The plate component this detail belongs to, or an empty string"),
    wording: z.enum(["paraphrase", "quotation"]),
    text: z.string().describe("A short handwritten trace, at most 12 words. If wording is quotation it must be copied exactly from the listener's words."),
    explanation: z.string().describe("At most 30 words on why that detail mattered to the listener, as they explained it. Third person."),
  })).describe("Exactly one trace per listener who spoke"),
  motifs: z.array(z.object({
    key: z.enum(motifKeys),
    near_component_id: z.string(),
    source_slot: slot,
    evidence_quote: z.string().describe("Exact phrase from any memory or response that justifies this drawing"),
    reason: z.string().describe("At most 12 words"),
  })).describe("0 to 3 small drawings, only when something actually said supports them"),
});
export type RawStory = z.infer<typeof storySchema>;

export type StoryInput = { mealA: string; mealB: string; listeningA: string; listeningB: string; components: { id: string; label: string; source_slot: Slot }[] };

export function cleanStoryLayer(raw: RawStory, input: StoryInput): StoryLayer {
  const ids = new Set(input.components.map((item) => item.id));
  const seatOf = new Map(input.components.map((item) => [item.id, item.source_slot]));
  const listening: Record<Slot, string> = { A: input.listeningA, B: input.listeningB };
  const evidence: Record<Slot, string[]> = { A: [input.mealA, input.listeningA], B: [input.mealB, input.listeningB] };
  const traces = (["A", "B"] as const).flatMap((listener) => {
    const trace = raw.traces.find((item) => item.listener_slot === listener && item.text.trim());
    if (!trace) return [];
    const source = listener === "A" ? "B" as const : "A" as const;
    const quoteOk = trace.wording !== "quotation" || quotedIn(trace.text, listening[listener]);
    return [{
      id: `trace-${listener.toLowerCase()}`,
      listener_slot: listener,
      source_slot: source,
      // A listener responds to the other seat's memory, so the trace can only sit on that seat's food.
      component_id: seatOf.get(trace.component_id) === source ? trace.component_id : "",
      // A failed exact-quote check is demoted to paraphrase rather than shown with quotation marks.
      wording: quoteOk ? trace.wording : "paraphrase" as const,
      text: trace.text.trim().slice(0, 120),
      explanation: trace.explanation.trim().slice(0, 300),
    }];
  });
  const motifs = raw.motifs
    .filter((motif) => evidence[motif.source_slot].some((turn) => quotedIn(motif.evidence_quote, turn)))
    .slice(0, 3)
    .map((motif) => ({ key: motif.key, near_component_id: ids.has(motif.near_component_id) ? motif.near_component_id : "", source_slot: motif.source_slot, reason: motif.reason.trim().slice(0, 100) }));
  const complete = traces.length === 2;
  return {
    status: raw.status === "ok" && complete ? "ok" : "needs_review",
    review_reason: raw.status === "ok" && complete ? "" : raw.review_reason.trim() || "A listening trace is missing.",
    traces,
    motifs,
  };
}

// ---------- MoMA picks ----------

export const pickSchema = z.object({
  picks: z.array(z.object({
    object_number: z.string(),
    linked_component_id: z.string(),
    connection: z.string().describe("One warm sentence of at most 16 words, to the two people, naming what this work shares with their plate (a food, colour, place, plant, animal or act) and what the work is, using only the listed metadata. Never say title, metadata or ingredient."),
  })).describe("Up to 3 works; fewer is better than a weak link"),
});
export type RawPicks = z.infer<typeof pickSchema>;

export type SearchResult = { search: CollectionSearch; works: MomaCandidate[] };

export function cleanSearches(searches: CollectionSearch[], components: { id: string }[]): CollectionSearch[] {
  const ids = new Set(components.map((item) => item.id));
  return searches
    .map((search) => ({ term: search.term.trim().toLowerCase(), component_id: ids.has(search.component_id) ? search.component_id : "" }))
    .filter((search, index, all) => /^[a-z][a-z' -]{1,24}$/.test(search.term) && all.findIndex((other) => other.term === search.term) === index)
    .slice(0, 5);
}

// Free, deterministic matching: one work per food in turn, preferring a mix of
// classifications. A food with several search terms rotates through them.
// For the mood and broad fallbacks the works are marked as linked by feeling, not food.
export function titlePicks(results: SearchResult[], components: { id: string; label: string }[], limit = 6, by: "food" | "mood" | "broad" = "food"): MomaWork[] {
  const foods = new Map<string, SearchResult[]>();
  for (const result of results) {
    const key = result.search.component_id || `term:${result.search.term}`;
    foods.set(key, [...(foods.get(key) ?? []), result]);
  }
  const picked: MomaWork[] = [];
  const seen = new Set<string>();
  const kinds = new Map<string, number>();
  for (let round = 0; picked.length < limit && round < 4; round += 1) {
    for (const group of foods.values()) {
      if (picked.length >= limit) break;
      for (let offset = 0; offset < group.length; offset += 1) {
        const { search, works } = group[(round + offset) % group.length];
        const choice = works.filter((work) => !seen.has(work.objectNumber))
          .sort((a, b) => (kinds.get(a.classification) ?? 0) - (kinds.get(b.classification) ?? 0))[0];
        if (!choice) continue;
        seen.add(choice.objectNumber);
        kinds.set(choice.classification, (kinds.get(choice.classification) ?? 0) + 1);
        if (by !== "food") {
          picked.push({ ...choice, term: search.term, match: "mood", linked_component_id: "", connection: moodLine(by === "mood" ? search.term : "", choice) });
          break;
        }
        const label = components.find((item) => item.id === search.component_id)?.label;
        picked.push({
          ...choice, term: search.term, match: "title", linked_component_id: search.component_id,
          connection: `Its title contains “${search.term}”${label ? `, which links it to the ${label.toLowerCase()} on your plate` : ""}.`,
        });
        break;
      }
    }
  }
  return picked;
}

export type PickPool = Map<string, { work: MomaCandidate; term: string }>;

export function pickPool(results: SearchResult[]): PickPool {
  const pool: PickPool = new Map();
  for (const { search, works } of results) for (const work of works.slice(0, 6)) if (!pool.has(work.objectNumber)) pool.set(work.objectNumber, { work, term: search.term });
  return pool;
}

// Only works Claude was actually shown survive, once each, at most three.
// Mood picks link by feeling, so they never point at one food.
export function acceptPicks(raw: RawPicks, pool: PickPool, components: { id: string }[], match: "claude" | "mood" = "claude"): MomaWork[] {
  const ids = new Set(components.map((item) => item.id));
  return raw.picks.flatMap((pick) => {
    const entry = pool.get(pick.object_number);
    return entry ? [{ ...entry.work, term: entry.term, match, linked_component_id: match === "claude" && ids.has(pick.linked_component_id) ? pick.linked_component_id : "", connection: pick.connection.trim().slice(0, 220) }] : [];
  }).filter((work, index, all) => all.findIndex((other) => other.objectNumber === work.objectNumber) === index).slice(0, 3);
}

const clamp = (value: number, min: number, max: number) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
