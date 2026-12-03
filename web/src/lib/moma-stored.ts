import type { MomaWork } from "./live-types.ts";

// The finish always shows a MoMA work in the drawn frame. When the live search finds nothing, or
// MoMA can't be reached, one of the works stored in fixtures/public/moma-snapshot.json stands in.
// Used by the server (findCollectionWorks) and the table itself (offline, or when the route fails).

// What kind of work it is, in the word a visitor would use, from the catalogue entry only.
const KINDS: Record<string, string> = {
  photograph: "photograph", print: "print", drawing: "drawing", painting: "painting", sculpture: "sculpture",
  film: "film", poster: "poster", video: "video", "illustrated book": "book", collage: "collage",
};
export function workKind(work: { classification: string; medium: string }): string {
  if (/\bdrawing\b/i.test(work.medium)) return "drawing";
  return KINDS[work.classification.trim().toLowerCase()] ?? "work";
}

// The line under a work linked by feeling. It names the feeling and the work, nothing about what the
// work shows: "For two stories of the sea, a photograph called Mouth of a Fish."
export function moodLine(mood: string, work: { title: string; classification: string; medium: string }): string {
  const named = `a ${workKind(work)} called ${work.title}`;
  return mood ? `For two stories of ${mood}, ${named}.` : `Set beside your two stories, ${named}.`;
}

// Feelings each stored work can stand for, read from its title only. "Made With Love: Noodles" says
// the food was made with love; "Mouth of a Fish" is of a fish, so the sea. The Heinz ketchup box
// carries no feeling its title supports, so it is only ever shown for a tomato on the plate.
const STORED_MOODS: Record<string, string[]> = {
  "7.2024.13": ["love", "care", "family", "home", "comfort", "warmth", "cooked for", "tenderness", "gratitude", "kindness"],
  "1772.2001": ["sea", "ocean", "coast", "beach", "seaside", "fishing", "river", "lake", "harbour", "harbor", "water", "boat"],
};
// When no mood word matches a stored work, the drawing about food made with love: every pair at
// this table told of a meal that reminds them of someone.
const DEFAULT_STORED = "7.2024.13";

const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim()} `;
const carries = (mood: string, tag: string) => words(mood).includes(words(tag));

export function storedWork(works: MomaWork[], terms: string[], moods: string[], options: { keepLines?: boolean } = {}): MomaWork | null {
  // A stored work that shares a search term with the plate comes first. The stored line was written
  // for the replay's plate, so other plates get a plain title match instead.
  for (const term of terms) {
    const work = works.find((item) => item.term === term);
    if (work) return options.keepLines ? work : { ...work, match: "title", linked_component_id: "", connection: `Its title shares “${term}” with your plate.` };
  }
  for (const mood of moods) {
    const work = works.find((item) => STORED_MOODS[item.objectNumber]?.some((tag) => carries(mood, tag)));
    if (work) return { ...work, term: mood, match: "mood", linked_component_id: "", connection: moodLine(mood, work) };
  }
  const work = works.find((item) => item.objectNumber === DEFAULT_STORED) ?? works[0];
  if (!work) return null;
  return { ...work, term: moods[0] ?? "", match: "mood", linked_component_id: "", connection: moodLine(moods[0] ?? "", work) };
}
