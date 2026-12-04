import type { Slot } from "./live-types.ts";

// Live captions both ways (Parth, December 3). Each person chooses their language on their consent
// card. While one person speaks, their finished phrases appear on a small card at the other person's
// edge, facing them, translated into the listener's language (as spoken when both chose the same one).
// The rules live here so they can be tested alone; the card is components/caption-card.tsx.

export const CAPTION_LANGS = ["en", "mr", "es"] as const;
export type CaptionLang = typeof CAPTION_LANGS[number];
export const MAX_CAPTION_CHARS = 400;

// The name each language goes by in itself, the name in English, and the browser recognizer's tag.
export const LANGS: Record<CaptionLang, { own: string; english: string; speech: string }> = {
  en: { own: "English", english: "English", speech: "en-US" },
  mr: { own: "मराठी", english: "Marathi", speech: "mr-IN" },
  es: { own: "Español", english: "Spanish", speech: "es-ES" },
};

// The tiny label on top of the card (build board §1.4): "Parth · मराठी → English". A live table doesn't know
// the speaker's name, so it shows the language pair alone; the replay adds the name.
export const captionLabel = (from: CaptionLang, to: CaptionLang, who?: string) => {
  const pair = from === to ? LANGS[from].own : `${LANGS[from].own} → ${LANGS[to].own}`;
  return who ? `${who} · ${pair}` : pair;
};

// topic: the question it was said on. A line from an earlier question leaves the card when the next one arrives.
// who: the speaker's name, when it is known (the replay). kind "ask": the listener's question back at Q2
// (board scene 04), shown as a smaller one-line card.
export type CaptionLine = { id: number; speaker: Slot; from: CaptionLang; to: CaptionLang; text: string; topic?: string; who?: string; kind?: "ask" };
// Keyed by the listener: the seat whose card shows the line.
export type Captions = Record<Slot, CaptionLine[]>;
// One card per side shows at a time; the line before it is kept only while it crossfades out (200 ms).
export const KEEP_LINES = 2;
export const FADE_AFTER_MS = 6000;
export const startCaptions = (): Captions => ({ A: [], B: [] });
export const listenerOf = (speaker: Slot): Slot => speaker === "A" ? "B" : "A";

// Lines arrive out of order when one translation is slower than the next; they show in the order said.
export function addLine(captions: Captions, line: CaptionLine, keep = KEEP_LINES): Captions {
  const listener = listenerOf(line.speaker);
  const lines = [...captions[listener].filter((item) => item.id !== line.id && item.topic === line.topic), line].sort((a, b) => a.id - b.id).slice(-keep);
  return { ...captions, [listener]: lines };
}

// ---- Batching ------------------------------------------------------------------------------------
// One call per finished phrase, but the recognizer often finishes a phrase after two or three words
// ("Yes", "my dad", "on Sundays"). Short phrases wait briefly for the next one from the same speaker,
// so a sentence costs one call rather than four. Anything sent is cut at the length the server takes.

export const MIN_WORDS = 5;
export const HOLD_MS = 1500;
export type Batch = { speaker: Slot | null; text: string; since: number };
export const startBatch = (): Batch => ({ speaker: null, text: "", since: 0 });
export type Send = { speaker: Slot; text: string };

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
const complete = (text: string) => words(text) >= MIN_WORDS || /[.?!।]$/.test(text.trim());

// Splits text into pieces of at most `max` characters, at spaces where possible.
export function pieces(text: string, max = MAX_CAPTION_CHARS): string[] {
  const out: string[] = [];
  let rest = text.trim().replace(/\s+/g, " ");
  while (rest.length > max) {
    const cut = rest.lastIndexOf(" ", max);
    const at = cut > max / 2 ? cut : max;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

export function gather(batch: Batch, speaker: Slot, text: string, now: number): { batch: Batch; send: Send[] } {
  const said = text.trim().replace(/\s+/g, " ");
  const send: Send[] = [];
  // A new speaker: whatever the last one left waiting goes now.
  if (batch.speaker && batch.speaker !== speaker && batch.text) send.push(...pieces(batch.text).map((piece) => ({ speaker: batch.speaker!, text: piece })));
  const joined = batch.speaker === speaker && batch.text ? `${batch.text} ${said}`.trim() : said;
  if (!joined) return { batch: startBatch(), send };
  if (complete(joined)) {
    send.push(...pieces(joined).map((piece) => ({ speaker, text: piece })));
    return { batch: startBatch(), send };
  }
  return { batch: { speaker, text: joined, since: batch.speaker === speaker && batch.text ? batch.since : now }, send };
}

// A short phrase that has waited long enough goes on its own.
export function due(batch: Batch, now: number, holdMs = HOLD_MS): { batch: Batch; send: Send[] } {
  if (!batch.speaker || !batch.text || now - batch.since < holdMs) return { batch, send: [] };
  return { batch: startBatch(), send: pieces(batch.text).map((piece) => ({ speaker: batch.speaker!, text: piece })) };
}

// ---- Seats ---------------------------------------------------------------------------------------
// Each person's consent card: their language and whether they let the table use the microphone.
export type SeatChoice = { lang: CaptionLang; mic: "allow" | "skip" | null };
export const startSeats = (): Record<Slot, SeatChoice> => ({ A: { lang: "en", mic: null }, B: { lang: "en", mic: null } });
export const bothChose = (seats: Record<Slot, SeatChoice>) => !!seats.A.mic && !!seats.B.mic;
export const anyAllowed = (seats: Record<Slot, SeatChoice>) => seats.A.mic === "allow" || seats.B.mic === "allow";
// The recognizer listens in the speaker's language, and not at all for someone who said no.
export const listenLang = (seats: Record<Slot, SeatChoice>, speaker: Slot) => seats[speaker].mic === "allow" ? LANGS[seats[speaker].lang].speech : null;

// ---- Spoken captions (build board §1.4) -----------------------------------------------------------
// The caption is read aloud in the listener's language, and each word is tinted as the voice reaches
// it. The words keep their own spacing; `start` is each word's first character, to match the speech
// engine's word boundaries (charIndex) against.
export type CaptionWord = { text: string; start: number };
export function captionWords(text: string): CaptionWord[] {
  const out: CaptionWord[] = [];
  for (const match of text.matchAll(/\S+/g)) out.push({ text: match[0], start: match.index ?? 0 });
  return out;
}
// The word a boundary event at this character falls in.
export function wordAt(words: CaptionWord[], charIndex: number): number {
  let at = 0;
  for (let i = 0; i < words.length; i += 1) if (words[i].start <= charIndex) at = i;
  return at;
}
// How long the voice will take, for the even timing used when the engine sends no word boundaries
// (or there is no voice for the language, or the page hasn't had a tap yet).
export const MS_PER_WORD: Record<CaptionLang, number> = { en: 400, mr: 520, es: 400 };
export const estimateMs = (words: number, lang: CaptionLang) => Math.max(1500, words * MS_PER_WORD[lang]);
// Even timing: the word being said `elapsed` ms in, or -1 once the time is up.
export function evenWord(words: number, elapsed: number, total: number): number {
  if (words <= 0 || elapsed >= total || elapsed < 0) return -1;
  return Math.min(words - 1, Math.floor((elapsed / total) * words));
}
