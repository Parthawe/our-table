import type { Slot } from "./live-types.ts";

// Hidden cards: notes that are not in the pile and only come up when the conversation needs them. One
// lands on top of a seat's pile; that person slides it away like any note, after the two have talked
// about it, and their pile carries on. Nothing here records what anyone said: the talking-over check
// uses only the two microphone levels, and the words check reads only what the table already
// transcribes (the meal and listening answers) and what people type (the dish's name, a typed memory).

export type MannersKind = "over" | "unkind" | "quiet" | "name";
export type MannersCard = { kind: MannersKind; text: string; seats: Slot[] };

export const MANNERS_TEXT: Record<MannersKind, string> = {
  over: "You're both talking at once. Pause. Who was in the middle of a story? Let them finish, then swap.",
  unkind: "That came out unkind. Talk about it for a moment, then say it another way.",
  quiet: "Your turn too. Tell them a little of yours, even a small part.",
  name: "Pick a name you'd both be glad to leave on the table for the next pair.",
};

// ---- Talking over each other ---------------------------------------------------------------------
// Both seats loud at the same moment, and neither channel far louder than the other (a voice leaking
// into the other microphone is much quieter than the person at that microphone). Short overlaps (a
// laugh, "mm-hm", finishing each other's sentence) are normal; only a sustained stretch counts.

export const OVER_DB = -42; // the level at which a seat's plate glows
const LEAK_DB = 12; // one channel this much louder than the other is one voice heard on both
const OVER_MS = 4000; // net overlap before a card
const DRAIN = 0.5; // overlap drains at half the rate it builds, so two voices must keep colliding

export type Overlap = { score: number };
export const startOverlap = (): Overlap => ({ score: 0 });

export function bothTalking(a: number, b: number) {
  return Number.isFinite(a) && Number.isFinite(b) && a > OVER_DB && b > OVER_DB && Math.abs(a - b) < LEAK_DB;
}

// One frame of levels (dB per seat) over dt milliseconds. Returns the new state and whether this frame
// crossed into "talking over each other".
export function overlapStep(state: Overlap, a: number, b: number, dt: number): { state: Overlap; over: boolean } {
  const score = Math.max(0, state.score + (bothTalking(a, b) ? dt : -dt * DRAIN));
  if (score >= OVER_MS) return { state: startOverlap(), over: true };
  return { state: { score }, over: false };
}

// ---- Unkind words ----------------------------------------------------------------------------------
// Words aimed at the other person: insults, telling them to shut up, threats. Swearing on its own is
// not flagged; people swear when they tell stories. The list is short and plain on purpose.

const INSULT = "(?:idiot|stupid|moron|dumb|loser|pathetic|useless|worthless|ugly|disgusting|boring|annoying|liar|creep)";
const UNKIND = [
  new RegExp(`\\byou(?:'re| are|r)? (?:so |such an? |an? |really |just )*${INSULT}\\b`, "i"),
  new RegExp(`\\byou ${INSULT}\\b`, "i"),
  /\bshut (?:up|it|your mouth)\b/i,
  /\b(?:fuck|screw|damn) (?:you|off)\b/i,
  /\bnobody cares\b/i,
  /\bwho cares\b.*\byou\b/i,
  /\bi(?:'ll| will| would| want to| wanna)? (?:kill|hurt|hit|punch|slap) you\b/i,
  /\bi hate you\b/i,
  /\bget lost\b/i,
];

export function unkind(text: string) {
  const plain = text.replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  return UNKIND.some((pattern) => pattern.test(plain));
}

// A dish name that would be unkind to leave on the table: the checks above, plus insults standing alone.
export function unkindName(name: string) {
  return unkind(name) || new RegExp(`\\b${INSULT}\\b`, "i").test(name) || /\b(?:fuck|shit|bitch|cunt|dick|ass(?:hole)?)\b/i.test(name);
}

// ---- One person not joining in --------------------------------------------------------------------
// On a spoken note, the other person has been talking for this long and this seat hasn't said a word.
export const QUIET_MS = 75_000;
export const quietSeat = (heard: Record<Slot, boolean>, firstHeardAt: number, now: number): Slot | null =>
  firstHeardAt && now - firstHeardAt >= QUIET_MS && heard.A !== heard.B ? (heard.A ? "B" : "A") : null;

// ---- How often ------------------------------------------------------------------------------------
// A card is a nudge, not a referee: each kind at most twice per pair, and never two within a minute.
export const MANNERS_GAP_MS = 60_000;
export const MANNERS_PER_KIND = 2;

export type MannersLog = { shown: Partial<Record<MannersKind, number>>; lastAt: number };
export const startManners = (): MannersLog => ({ shown: {}, lastAt: -Infinity });

export function mayShow(log: MannersLog, kind: MannersKind, now: number) {
  // The name card is a gate (the name can't be kept), so it always shows.
  if (kind === "name") return true;
  return (log.shown[kind] ?? 0) < MANNERS_PER_KIND && now - log.lastAt >= MANNERS_GAP_MS;
}
export const noteShown = (log: MannersLog, kind: MannersKind, now: number): MannersLog =>
  ({ shown: { ...log.shown, [kind]: (log.shown[kind] ?? 0) + 1 }, lastAt: now });

// ---- Staff record ----------------------------------------------------------------------------------
// Kept on the table computer only (browser storage), for the operator page: what kind of card came up
// and when. No words, no seat, no names.
export const MANNERS_KEY = "our-table:manners";
export type MannersEntry = { kind: MannersKind; at: string };
