"use client";

import { LANGS, estimateMs, evenWord, wordAt, type CaptionLang, type CaptionWord } from "../lib/captions";

// Spoken captions (build board §1.4). Each new caption is read aloud by a voice in the listener's
// language (the browser's own speechSynthesis; nothing leaves the machine beyond what the browser's
// voice does), and the card is told which word the voice has reached, from the engine's word
// boundaries or, when it sends none, by even timing across the words.
//
// - One voice for the whole table: a new caption cuts off the one being read.
// - Browsers block sound before the page has had a tap or a key, so until then the caption is not
//   spoken; the words are still tinted with even timing.
// - No voice for the language (a Mac has no Marathi voice by default): even timing, no sound.
// - While a caption is being read aloud, `voicing` is true, and the table stops the recognizer so the
//   voice isn't transcribed as the next person's words.

let speaking = false;
const listeners = new Set<() => void>();
const setSpeaking = (on: boolean) => { if (on !== speaking) { speaking = on; listeners.forEach((listener) => listener()); } };
export const voicing = {
  subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  get: () => speaking,
  server: () => false,
};

let gestured = false;
if (typeof window !== "undefined") {
  const mark = () => { gestured = true; };
  window.addEventListener("pointerdown", mark, { capture: true, once: true });
  window.addEventListener("keydown", mark, { capture: true, once: true });
  // Voices load late in Chrome; asking once starts the load.
  window.speechSynthesis?.getVoices();
}
const hasGesture = () => gestured || !!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive;

const NOVELTY = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;

// A voice for the language: the exact tag first (mr-IN, en-US), then any voice in that language, a
// local one before a network one.
export function voiceFor(lang: CaptionLang): SpeechSynthesisVoice | null {
  const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
  if (!synth) return null;
  const voices = synth.getVoices();
  const tag = LANGS[lang].speech.toLowerCase();
  const same = (voice: SpeechSynthesisVoice) => voice.lang.toLowerCase().replace("_", "-");
  // macOS also lists novelty voices (singing, whispering, robots); they never read a caption.
  const inLang = voices.filter((voice) => same(voice).split("-")[0] === lang && !NOVELTY.test(voice.name));
  return inLang.find((voice) => same(voice) === tag && voice.localService) ?? inLang.find((voice) => same(voice) === tag)
    ?? inLang.find((voice) => voice.localService) ?? inLang[0] ?? null;
}

let current = 0; // the job being read; a newer one makes the older one's callbacks do nothing
let stopCurrent: (() => void) | null = null;

// Reads one caption. onWord(i): the word being said, -1 once the voice has stopped. Returns a cancel.
export function speakCaption(text: string, lang: CaptionLang, words: CaptionWord[], onWord: (index: number) => void): () => void {
  stopCurrent?.(); // the caption being read stops, and its card goes plain
  const job = (current += 1);
  const live = () => job === current;
  const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
  const total = estimateMs(words.length, lang);
  let started = performance.now();
  let boundaries = false; // the engine is sending word boundaries, so even timing stands down
  let audio = false; // the voice is actually speaking
  let ended = false;
  let last = -2;
  const show = (index: number) => { if (live() && index !== last) { last = index; onWord(index); } };
  const finish = () => {
    if (ended) return;
    ended = true;
    window.clearInterval(timer);
    if (live()) { show(-1); setSpeaking(false); }
  };
  const timer = window.setInterval(() => {
    if (!live()) { window.clearInterval(timer); return; }
    if (boundaries) return;
    const index = evenWord(words.length, performance.now() - started, total);
    // With the voice still going, the last word holds until it stops.
    if (index === -1) { if (audio) show(words.length - 1); else finish(); return; }
    show(index);
  }, 60);

  const voice = voiceFor(lang);
  synth?.cancel();
  if (synth && voice && hasGesture()) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.95;
    utterance.onstart = () => { if (!live()) return; audio = true; started = performance.now(); setSpeaking(true); };
    utterance.onboundary = (event) => {
      if (!live() || (event.name && event.name !== "word")) return;
      boundaries = true;
      show(wordAt(words, event.charIndex));
    };
    utterance.onend = finish;
    utterance.onerror = () => { audio = false; if (live()) setSpeaking(false); }; // even timing runs on
    synth.speak(utterance);
  }
  show(evenWord(words.length, 0, total));

  const stop = () => {
    if (!live()) return;
    window.clearInterval(timer);
    show(-1);
    current += 1;
    ended = true;
    stopCurrent = null;
    setSpeaking(false);
    synth?.cancel();
  };
  stopCurrent = stop;
  return stop;
}
