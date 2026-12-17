// Shapes shared by the live typed-mode client and its server routes.
// Every value here comes from validated server responses; none is executable markup.

export type Slot = "A" | "B";

export type PlateShape = {
  component_id: string;
  d: string;
  fill: string;
  stroke: string;
  stroke_width: number;
  opacity: number;
};

export type Component = {
  id: string;
  label: string;
  source_slot: Slot;
  evidence_quote: string;
};

export type Composition = {
  status: "ok" | "needs_review";
  review_reason: string;
  components: Component[];
  origins: { slot: Slot; summary: string }[];
  combination_explanation: string;
  shapes: PlateShape[];
  collection_search_terms: string[];
  // 2 or 3 words for the feeling the two stories share. Missing on plates composed before it existed.
  mood?: string[];
  // Online only: lets this pair save this dish (server/save-ticket.ts).
  save_ticket?: string;
};

export const motifKeys = ["pan", "spoon", "pot", "steam", "leaf", "cup", "flame", "fork"] as const;
export type MotifKey = (typeof motifKeys)[number];

export type Trace = {
  id: string;
  listener_slot: Slot;
  source_slot: Slot;
  component_id: string;
  wording: "paraphrase" | "quotation";
  text: string;
  explanation: string;
};

export type Motif = { key: MotifKey; near_component_id: string; source_slot: Slot; reason: string };

export type StoryLayer = {
  status: "ok" | "needs_review";
  review_reason: string;
  traces: Trace[];
  motifs: Motif[];
};

export type MomaWork = {
  objectNumber: string;
  title: string;
  artist: string;
  date: string;
  medium: string;
  classification: string;
  creditLine: string;
  onView: boolean;
  thumbnail: string | null;
  url: string;
  connection: string;
  linked_component_id: string;
  term: string;
  // title: its title contains a search term. claude: Claude linked it to a food on the plate.
  // mood: linked by the feeling the two stories share, not by a shared food.
  match: "title" | "claude" | "mood";
  // From the catalogue entry (lib/moma-media.ts). Missing on works stored before they existed.
  kind?: string;
  year?: number | null;
  // Scene 11 (build board §3.3): how the work meets each seat's story, one line of why, and the same
  // words in Marathi, written in the same call so nothing waits on a translation. Claude's picks only.
  linkA?: WorkLink;
  linkB?: WorkLink;
  why?: string;
  mr?: { title: string; labelA: string; labelB: string; why: string };
};
export type WorkLink = { detailInWork: string; detailInStory: string; label: string };

export type CollectionSearch = { term: string; component_id: string };
// fallback says how far the search had to go past the stories: their mood words, broad terms, or a stored work.
export type CollectionResult = { works: MomaWork[]; searched: string[]; matcher: "title" | "claude"; note?: string; fallback?: "mood" | "broad" | "stored" };
// Dated title-match results for the static GitHub Pages copy, written by scripts/moma-snapshot.ts.
export type MomaSnapshot = CollectionResult & { captured_on: string; source: string };

export type LiveStatus = {
  claude: boolean;
  moma: boolean;
  model: string;
  budget: { limit: number; spent: number; reserved: number; remaining: number };
  // Deepgram live transcription: configured means DEEPGRAM_API_KEY is set (and not in public demo mode).
  speech: { configured: boolean; browser: boolean; budget: { limit: number; spent: number; reserved: number; remaining: number; rate_per_minute: number } };
  // A copy on a web host (OUR_TABLE_HOSTED=1): live mode works.
  hosted: boolean;
  // Whether a plate both people keep is saved: always on the table computer; online only with a database.
  saves: boolean;
};

export type ApiError = { error: string; detail?: string };

// A plate a pair chose to leave on the table. Public fields only: no typed
// words, no evidence quotes. Stored on this computer in web/.data/plates.json.
export type SavedPlate = {
  id: string;
  saved_at: string;
  consent: "both_seats_agreed_on_screen";
  name?: string; // what the pair called the dish, when they named it (the face-to-face table)
  components: { id: string; label: string; source_slot: Slot }[];
  shapes: PlateShape[];
  origins: { slot: Slot; summary: string }[];
  combination_explanation: string;
  traces: (Omit<Trace, "wording"> & { wording: "paraphrase" })[];
  motifs: Motif[];
  // The MoMA work shown beside the plate when it was kept (catalogue fields only), so anyone who opens
  // the plate later sees it with its reference. Older plates don't have one.
  moma?: SavedMoma;
};
export type SavedMoma = { objectNumber: string; title: string; artist: string; date: string; classification: string; medium: string; thumbnail: string | null; connection: string };
