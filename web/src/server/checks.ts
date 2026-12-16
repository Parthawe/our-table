import { z } from "zod";
import { motifKeys } from "../lib/live-types.ts";
import type { CollectionSearch, Composition, MomaWork, PlateShape, Slot, StoryLayer } from "../lib/live-types.ts";
import type { MomaCandidate } from "./moma.ts";
import { drawElements, foodColourKeys, foodFormKeys } from "./food-art.ts";
import { moodLine } from "../lib/moma-stored.ts";
import { kindGroup } from "../lib/moma-media.ts";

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

export function cleanComposition(raw: RawComposition, mealA: string, mealB: string): Composition {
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
export function cleanMood(mood: unknown, max = 3): string[] {
  if (!Array.isArray(mood)) return [];
  return mood.flatMap((word) => typeof word === "string" ? [word.trim().toLowerCase().replace(/\s+/g, " ").replace(/[.!,;]+$/, "")] : [])
    .filter((word, index, all) => /^[a-z][a-z' -]{1,24}$/.test(word) && word.split(" ").length <= 3 && all.indexOf(word) === index)
    .slice(0, max);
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

const workLinkSchema = z.object({
  detailInWork: z.string().describe("One detail the work's catalogue entry itself names: a word of its name, its medium, kind or year, or its description. Never a guess at what the picture shows."),
  detailInStory: z.string().describe("The detail from that person's story it meets"),
  label: z.string().describe("At most 13 words: first the artist or the work (what the artist did, lived or hoped for), then the matching detail in that person's story, written about the person (her father, his mother), never you or your"),
});

export const pickSchema = z.object({
  picks: z.array(z.object({
    object_number: z.string(),
    linked_component_id: z.string(),
    connection: z.string().describe("One sentence of at most 24 words, to the two people: the specific detail from one person's story (the left seat's or the right seat's) and what the work is, with its year when given, using only the listed catalogue entry. Never say title, metadata or ingredient."),
    // Scene 11 (build board §3.3): the arrows from the work to each story, the why-line, and Marathi.
    linkA: workLinkSchema.describe("How the work meets the left seat's story"),
    linkB: workLinkSchema.describe("How the work meets the right seat's story"),
    why: z.string().describe("At most 45 words: what one of them said (quoted or closely paraphrased); the work's exact title, year and medium with one concrete visual detail; one documented fact about the artist's life and how it mirrors what was said."),
    mr: z.object({
      title: z.string().describe("The work's name in Marathi (Devanagari); names of people and brands kept as they are"),
      labelA: z.string().describe("linkA.label in Marathi"),
      labelB: z.string().describe("linkB.label in Marathi"),
      why: z.string().describe("why in Marathi"),
    }),
  })).describe("Up to 4 works, closest link first; fewer is better than a weak link"),
});
export type RawPicks = z.infer<typeof pickSchema>;
type RawPick = RawPicks["picks"][number];
type LinkKeys = "linkA" | "linkB" | "why" | "mr";
// Picks written before scene 11's links existed (and test fixtures) may leave the links out.
export type LoosePicks = { picks: (Omit<RawPick, LinkKeys> & Partial<Pick<RawPick, LinkKeys>>)[] };

const words = (text: string, max: number) => text.trim().replace(/\s+/g, " ").split(" ").slice(0, max).join(" ");
// Scene 11's links for one pick, trimmed to the card's lengths (labels 13 words, why 45), or nothing
// when Claude left a label or the why-line empty.
export function pickLinks(pick: Partial<Pick<RawPick, LinkKeys>>): Pick<MomaWork, LinkKeys> {
  const link = (value: RawPick["linkA"] | undefined) => value && value.label.trim()
    ? { detailInWork: words(value.detailInWork, 20), detailInStory: words(value.detailInStory, 20), label: words(value.label, 13) } : null;
  const linkA = link(pick.linkA), linkB = link(pick.linkB);
  const why = pick.why ? words(pick.why, 45) : "";
  if (!linkA || !linkB || !why) return {};
  const mr = pick.mr && pick.mr.why.trim() && pick.mr.labelA.trim() && pick.mr.labelB.trim()
    ? { title: pick.mr.title.trim().slice(0, 160), labelA: pick.mr.labelA.trim().slice(0, 140), labelB: pick.mr.labelB.trim().slice(0, 140), why: pick.mr.why.trim().slice(0, 640) }
    : undefined;
  return { linkA, linkB, why, ...(mr ? { mr } : {}) };
}

export type SearchResult = { search: CollectionSearch; works: MomaCandidate[] };

// At most four works reach the finish: the main frame and up to three more to swipe through.
export const FINISH_WORKS = 4;

// What the browser gets of a catalogue entry: everything but the description, which only Claude reads.
export function publicWork(work: MomaCandidate): Omit<MomaWork, "connection" | "linked_component_id" | "term" | "match"> {
  return {
    objectNumber: work.objectNumber, title: work.title, artist: work.artist, date: work.date, medium: work.medium,
    classification: work.classification, creditLine: work.creditLine, onView: work.onView, thumbnail: work.thumbnail, url: work.url,
    kind: work.kind, year: work.year,
  };
}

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
          picked.push({ ...publicWork(choice), term: search.term, match: "mood", linked_component_id: "", connection: moodLine(by === "mood" ? search.term : "", choice) });
          break;
        }
        const label = components.find((item) => item.id === search.component_id)?.label;
        picked.push({
          ...publicWork(choice), term: search.term, match: "title", linked_component_id: search.component_id,
          connection: `Its title contains “${search.term}”${label ? `, which links it to the ${label.toLowerCase()} on your plate` : ""}.`,
        });
        break;
      }
    }
  }
  return picked;
}

export type PickPool = Map<string, { work: MomaCandidate; term: string }>;

// Up to eight candidates per search, taken in turn from each kind of work (pictures, moving pictures,
// sound, books) so a film or a book found by the search reaches Claude even when prints outnumber it.
// Within a kind the search's own ranking holds.
export function pickPool(results: SearchResult[], perSearch = 8): PickPool {
  const pool: PickPool = new Map();
  for (const { search, works } of results) {
    const groups = new Map<string, MomaCandidate[]>();
    for (const work of works) {
      if (pool.has(work.objectNumber)) continue;
      const group = kindGroup(work.kind);
      groups.set(group, [...(groups.get(group) ?? []), work]);
    }
    const queues = [...groups.values()];
    for (let taken = 0, round = 0; taken < perSearch && queues.some((queue) => round < queue.length); round += 1) {
      for (const queue of queues) {
        const work = queue[round];
        if (!work || taken >= perSearch) continue;
        pool.set(work.objectNumber, { work, term: search.term });
        taken += 1;
      }
    }
  }
  return pool;
}

// Only works Claude was actually shown survive, once each, at most four.
// Mood picks link by feeling, so they never point at one food.
export function acceptPicks(raw: LoosePicks, pool: PickPool, components: { id: string }[], match: "claude" | "mood" = "claude"): MomaWork[] {
  const ids = new Set(components.map((item) => item.id));
  return raw.picks.flatMap((pick) => {
    const entry = pool.get(pick.object_number);
    return entry ? [{ ...publicWork(entry.work), term: entry.term, match, linked_component_id: match === "claude" && ids.has(pick.linked_component_id) ? pick.linked_component_id : "", connection: pick.connection.trim().slice(0, 220), ...pickLinks(pick) }] : [];
  }).filter((work, index, all) => all.findIndex((other) => other.objectNumber === work.objectNumber) === index).slice(0, FINISH_WORKS);
}

const clamp = (value: number, min: number, max: number) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
