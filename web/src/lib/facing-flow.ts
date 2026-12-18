import type { Slot } from "./live-types.ts";

// The face-to-face table (storyboard V2): each seat has a pile of post-it notes on its plate, one
// question per note and no numbers. A person slides their own top note away when they're ready; the
// next note appears only when both have. On a spoken question they take turns (Parth and Alfonssette,
// December 2): the top seat's plate glows, they talk, and they slide (or tap) their note to pass the
// turn; then the other plate glows. Only the glowing plate talks. This file holds the rules, so they
// can be tested alone.

export type NoteKey = "intro" | "q1" | "q2" | "q3" | "q4" | "q5" | "keep";
export type Note = {
  key: NoteKey;
  text: string;
  // Spoken questions: the safety net needs both seats to have been heard before a note slides.
  spoken: boolean;
  // Q2, Q3 and Q4 are transcribed (storyboard v3 draws symbols from Q3's good news); Q1 is spoken
  // but never recorded.
  record: "meal" | "news" | "listening" | null;
};

export const NOTES: readonly Note[] = [
  { key: "intro", text: "Hold this note and swipe it to the right when you're ready. The next one comes when you've both done yours.", spoken: false, record: null },
  { key: "q1", text: "What did you eat today, and where were you?", spoken: true, record: null },
  { key: "q2", text: "A meal that reminds you of someone? The person, the kitchen, the table.", spoken: true, record: "meal" },
  { key: "q3", text: "Something good that happened to you recently, big or small?", spoken: true, record: "news" },
  { key: "q4", text: "One detail from their story that stayed with you, and why?", spoken: true, record: "listening" },
  { key: "q5", text: "What would you name this dish? Name it together, then press Done.", spoken: false, record: null },
  // Short enough to fit the small note at the table's edge without the paper stretching.
  { key: "keep", text: "Keep this plate? Swipe it right.", spoken: false, record: null },
];
export const noteIndex = (key: NoteKey) => NOTES.findIndex((note) => note.key === key);

export type FlowState = {
  index: number; // the note both seats are on
  slid: Record<Slot, boolean>; // who has slid the current note away
  heard: Record<Slot, boolean>; // whose voice the table has heard on the current note
  turn: Slot | null; // on a spoken question, whose turn it is to talk (`first` first); otherwise null
  first: Slot; // who talks first on each spoken question: A at the table; B in the replay, as in the film
};
export const startFlow = (index = 0, first: Slot = "A"): FlowState => ({ index, slid: { A: false, B: false }, heard: { A: false, B: false }, turn: NOTES[index]?.spoken ? first : null, first });

export type SlideContext = {
  micOn: boolean; // the safety net only applies while the microphone can hear
  patient?: boolean; // the turn has gone on long enough that the net lets go (the microphone may not hear them)
  nameReady: boolean; // the naming note slides once the shared name has letters, typed by both seats
  gate?: (note: Note) => boolean; // anything else that must be true (the dish being ready, say)
};

// Whether this seat may slide its current note away now.
export function canSlide(state: FlowState, seat: Slot, context: SlideContext) {
  const note = NOTES[state.index];
  if (!note || state.slid[seat]) return false;
  // A spoken question: only the person whose turn it is, and (while the microphone can hear) only once
  // it has heard them, unless they've waited long enough for that.
  if (note.spoken && state.turn !== seat) return false;
  if (note.spoken && context.micOn && !context.patient && !state.heard[seat]) return false;
  if (note.key === "q5" && !context.nameReady) return false;
  return context.gate ? context.gate(note) : true;
}

// One seat slides its note. When the second seat does too, both move on together.
export function slide(state: FlowState, seat: Slot, context: SlideContext): FlowState {
  if (!canSlide(state, seat, context)) return state;
  const slid = { ...state.slid, [seat]: true };
  if (slid.A && slid.B) return startFlow(state.index + 1, state.first);
  // On a spoken question the turn passes to the other person.
  return { ...state, slid, turn: state.turn ? (seat === "A" ? "B" : "A") : null };
}

// Parth's hidden key: both seats move on one note, whatever the safety net says.
export const advance = (state: FlowState): FlowState => startFlow(Math.min(state.index + 1, NOTES.length), state.first);

export function hear(state: FlowState, seat: Slot): FlowState {
  return state.heard[seat] ? state : { ...state, heard: { ...state.heard, [seat]: true } };
}

// ---- Who said it ---------------------------------------------------------------------------------
// The browser's recognizer hears the room through one stream, so each finished phrase is given to the
// seat whose own microphone channel carried more sound while it was spoken. With one shared
// microphone (no difference between channels), the storyboard's order decides: A answers first, and
// the answer passes to B after a pause once A has said a little.

export type Heard = { A: string[]; B: string[]; monoSeat: Slot; lastAt: number; monoWords: number };
export const startHeard = (): Heard => ({ A: [], B: [], monoSeat: "A", lastAt: 0, monoWords: 0 });

const DB_MARGIN = 3; // one channel must be at least this much louder to decide
const HANDOVER_PAUSE_MS = 3000;
const HANDOVER_WORDS = 8;

// energy: the summed linear power heard on each seat's channel since the previous phrase.
export function attribute(heard: Heard, text: string, energy: [number, number], at: number): Heard {
  const words = text.trim();
  if (!words) return heard;
  const [a, b] = energy;
  const db = a > 0 && b > 0 ? 10 * Math.log10(a / b) : a > 0 ? Infinity : b > 0 ? -Infinity : 0;
  let seat: Slot;
  let { monoSeat, monoWords } = heard;
  if (db >= DB_MARGIN) seat = "A";
  else if (db <= -DB_MARGIN) seat = "B";
  else {
    if (monoSeat === "A" && monoWords >= HANDOVER_WORDS && heard.lastAt && at - heard.lastAt >= HANDOVER_PAUSE_MS) { monoSeat = "B"; monoWords = 0; }
    seat = monoSeat;
    monoWords += words.split(/\s+/).length;
  }
  return { ...heard, [seat]: [...heard[seat], words], monoSeat, monoWords, lastAt: at };
}
export const heardText = (heard: Heard, seat: Slot) => heard[seat].join(" ").trim();
// The first `max` characters of what someone said, cut at a word where one is near.
export function clipWords(text: string, max: number) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return (space > max * 0.8 ? cut.slice(0, space) : cut).trim();
}

// ---- The shared name -----------------------------------------------------------------------------
// Both people type into one name at once, like a shared document: each has a cursor, each letter keeps
// the colour of whoever typed it, and either can delete or rewrite any of it.

export type Letter = { ch: string; by: Slot };
export type SharedName = { letters: Letter[]; cursor: Record<Slot, number> };
export const NAME_MAX = 40;
export const emptyName = (): SharedName => ({ letters: [], cursor: { A: 0, B: 0 } });
const other = (seat: Slot): Slot => seat === "A" ? "B" : "A";

export function typeLetter(name: SharedName, seat: Slot, ch: string, max = NAME_MAX): SharedName {
  if (!ch || name.letters.length >= max) return name;
  const at = name.cursor[seat];
  const letters = [...name.letters.slice(0, at), { ch, by: seat }, ...name.letters.slice(at)];
  // The other cursor keeps its place in the text: anything at or after the insert moves along.
  const theirs = name.cursor[other(seat)];
  return { letters, cursor: { [seat]: at + 1, [other(seat)]: theirs >= at ? theirs + 1 : theirs } as Record<Slot, number> };
}

export function deleteLetter(name: SharedName, seat: Slot): SharedName {
  const at = name.cursor[seat];
  if (at <= 0) return name;
  const letters = [...name.letters.slice(0, at - 1), ...name.letters.slice(at)];
  const theirs = name.cursor[other(seat)];
  return { letters, cursor: { [seat]: at - 1, [other(seat)]: theirs >= at ? theirs - 1 : theirs } as Record<Slot, number> };
}

export function moveCursor(name: SharedName, seat: Slot, delta: number): SharedName {
  const at = Math.max(0, Math.min(name.letters.length, name.cursor[seat] + delta));
  return { ...name, cursor: { ...name.cursor, [seat]: at } };
}

export const nameText = (name: SharedName) => name.letters.map((letter) => letter.ch).join("").replace(/\s+/g, " ").trim();

// ---- Symbols as people talk (storyboard v3, 04–05) -----------------------------------------------
// Finished phrases gather per person until there are a few words of a thought, then go to Claude for
// the things to draw. At most `max` asks per person per question.

export type Phrases = { text: Record<Slot, string>; asked: Record<Slot, number> };
export const startPhrases = (): Phrases => ({ text: { A: "", B: "" }, asked: { A: 0, B: 0 } });

export function gatherPhrase(state: Phrases, seat: Slot, phrase: string, max = 4, minWords = 6): { state: Phrases; ask: string | null } {
  const text = `${state.text[seat]} ${phrase}`.trim();
  if (!text || text.split(/\s+/).length < minWords || state.asked[seat] >= max) {
    return { state: { ...state, text: { ...state.text, [seat]: text } }, ask: null };
  }
  return { state: { text: { ...state.text, [seat]: "" }, asked: { ...state.asked, [seat]: state.asked[seat] + 1 } }, ask: text };
}
