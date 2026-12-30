"use client";

import { createPortal } from "react-dom";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import "./facing-table.css";
import "./dish-naming.css"; // board 09–10: the dish and the naming, after facing-table.css so it wins
import { SeatStage, SharedPlateArt, tableArt } from "./facing-setting";
import { NotePile } from "./note-pile";
import { NameKeyboard, NameLine, type KeyAction } from "./name-keyboard";
import { useSpeechCapture } from "./speech-capture";
import { FacingMicCheck } from "./facing-mic-check";
import {
  NOTES, advance, attribute, canSlide, clipWords, deleteLetter, emptyName, gatherPhrase, hear, heardText, moveCursor, nameText, noteIndex, slide, startFlow,
  startHeard, startPhrases, typeLetter, type FlowState, type Heard, type Phrases, type SharedName, type SlideContext,
} from "../lib/facing-flow";
import { liveBackend, type Keepsake, type ListenRequest, type TableBackend } from "../lib/table-backend";
import { sameWord } from "../lib/symbol-words";
import { SymbolPencil } from "./symbol-doodle";
import { FinishExplore, type ExploreSymbol } from "./finish-explore";
import { EXPLORE_REPLAY_LANGS, REPLAY_DRAFTS, REPLAY_EXPLORE_SYMBOLS } from "../lib/explore-texts";
import { REPLAY_WORKS } from "../lib/replay-works";
import { RemotePairing, useRemoteControl, type RemoteCommand } from "./remote-pairing";
import { createReplayBackend, replayAskBack, replayCaptions, replayEarlierPlates, replayLangs, replayNames, replayNews, replayTexts } from "../lib/replay";
import { SeatConsent, TableResting } from "./seat-consent";
import { hasBrowserRecognition } from "../lib/speech/browser-recognition";
import { CaptionCard, translateLive, useLiveCaptions } from "./caption-card";
import { anyAllowed, bothChose, listenLang, startSeats, type SeatChoice } from "../lib/captions";
import { askFrom, askKind, askTick, heardIn, speakerNow, startAskBack, type AskBack } from "../lib/ask-back";
import { voicing } from "./spoken-caption";
import type { Listening, TableSymbol, TableWords } from "../lib/table-words-types";
import { dishPng } from "../lib/dish-png";
import {
  MANNERS_KEY, MANNERS_TEXT, mayShow, noteShown, overlapStep, startManners, startOverlap, unkind, unkindName,
  type MannersCard, type MannersEntry, type MannersKind,
} from "../lib/table-manners";
import type { Composition, LiveStatus, MomaSnapshot, MomaWork, SavedPlate, Slot } from "../lib/live-types";
import momaSnapshot from "../fixtures/public/moma-snapshot.json";
import { storedWork } from "../lib/moma-stored";

// The face-to-face table (storyboard V2, December 1). Person A sits at the top, person B at the bottom;
// A's half of the screen is turned to face A. Each has a place setting and a plate in their colour with a
// pile of post-it notes on it. Sliding a note away is the only control until the naming: the next note
// comes when both have slid theirs. A plate glows while its person speaks. Q2 (a meal memory) and Q4
// (what stayed with you) are transcribed. Claude starts the one dish from both meals as soon as Q2
// ends, so it is ready when, after Q4, the two plates slide together and the pair name it on two keyboards. Nothing is kept unless both slide
// their last note.

const SEATS: Slot[] = ["A", "B"];
const GLOW_DB = -42; // a seat glows while its channel is louder than this
const GLOW_HOLD_MS = 450;

// final: retrying can't help (the budget is used up), so no "Try again".
type Job<T> = { state: "idle" | "pending" | "ready" | "error"; data?: T; error?: string; final?: boolean };
type KeepState = { state: "none" | "saving" | "saved" | "error"; keepsake?: Keepsake | null; plateId?: string; error?: string };
// When the table didn't hear a meal memory (no microphone, or nothing transcribed), that person types it
// in a few words on their own keyboard before the plate is painted.
type Ask = { seats: Slot[]; text: Record<Slot, SharedName>; done: Record<Slot, boolean> };
const MEMORY_MAX = 160;

const CLEAR_MS = 1600;
const NO_WORDS_MS = 20_000; // voices with no words for this long on a recorded question: tell staff
// Storyboard v3: where a symbol can be drawn in a half of the table, in --u from the centre of its top
// edge: beside the place setting, clear of the mat, the napkin, the cup and the earlier plates.
// The naming note waits at the right edge (x 420–620, y 294–494), so the right side's lower spots sit outside it.
const SYMBOL_SPOTS: [number, number][] = [[-560, 100], [560, 100], [-660, 240], [660, 200], [-560, 330], [560, 240], [-660, 440], [675, 330], [-540, 470], [675, 450]];
const CUE_FALLBACK = "You both shared a meal.";
// Each earlier plate's rim in its own colours, the same every time for the same plate.
// The ten sample plates each get their own; any other plate takes one from its id.
const RIM_HUES = [0, 35, 70, 105, 150, 185, 215, 250, 285, 320];
const SAMPLE_RIMS = new Map(replayEarlierPlates.map((plate, i) => [plate.id, RIM_HUES[i % RIM_HUES.length]]));
// Online, the kept plates come first and the example plates fill the ring until there are ten.
const withSamples = (plates: SavedPlate[], current: SavedPlate[]) =>
  [...plates, ...current.filter((plate) => SAMPLE_RIMS.has(plate.id))].slice(0, Math.max(10, plates.length));
// The replay's scenes, for its Pause and Replay scene buttons. Seat A is Parth, Seat B Alfonssette.
const noSubscribe = () => () => undefined;
const ignoreKey = () => undefined; // the replay's keyboards (keys and Done) are pressed by the replay only
// Alfonssette answers first, as in the film (Commercial Cut).
const REPLAY_SCENES = ["Start", "Q1", "Q2 · Alfonssette", "Q2 · Parth", "Q2 · Asking back", "Q3 · Alfonssette", "Q3 · Parth",
  "Q4 · Alfonssette", "Q4 · Parth", "Naming", "Explore", "Plates"];
const rimHue = (id: string) => SAMPLE_RIMS.get(id) ?? RIM_HUES[[...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7) % RIM_HUES.length];

// The table's arrangement follows the screen. The server renders the stacked table; the browser
// switches on its first paint and whenever the screen turns or resizes.
// - A screen standing vertical: the tall table, each person at a short end (top and bottom).
// - A wide screen (a desktop, a laptop, the ViewSonic): the same tall table turned on its side, so
//   the two people sit at the left and right ends and the plates come out larger. ?seats=stacked
//   keeps the earlier arrangement, the seats along the top and bottom of a wide screen.
const useMedia = (query: string) => useSyncExternalStore(
  (changed) => { const list = window.matchMedia(query); list.addEventListener("change", changed); return () => list.removeEventListener("change", changed); },
  () => window.matchMedia(query).matches,
  () => false,
);
type PlacedSymbol = TableSymbol & { key: string; note: "q2" | "q3"; spot: number; tilt: number; size: number };
const SYMBOLS_PER_ANSWER = 4; // ai.md: up to four per person per question
const MAX_EARLIER = 40; // earlier plates kept in view
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
// The recognizer's turn for each spoken question. Q1 isn't recorded, but its words are captioned as
// they're said, under listening_b (which this table doesn't otherwise use; nothing is kept from it).
const turnFor = (key: string) => key === "q1" ? "listening_b" as const : key === "q2" ? "meal_a" as const : key === "q3" ? "meal_b" as const : "listening_a" as const;

// drive (the /present page): the replay's content, moved on by hand. Nothing plays by itself: the two
// presenters swipe the notes, type the name, tap Explore and keep the plate; each answer and its caption
// play when that person's turn comes.
export default function FacingTable({ replay = false, drive = false, idleSeconds = 180, stacked = false }: { replay?: boolean; drive?: boolean; idleSeconds?: number; stacked?: boolean }) {
  // The replay plays itself, unless it is driven by hand.
  const scripted = replay && !drive;
  // /replay?controls shows the scene bar (for filming); visitors get the replay alone.
  const filming = useSyncExternalStore(noSubscribe, () => new URLSearchParams(window.location.search).has("controls"), () => false);
  const [backend] = useState<TableBackend>(() => replay ? createReplayBackend() : liveBackend);
  const { capture, snapshot } = useSpeechCapture();
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [mic, setMic] = useState<"ask" | "opening" | "check" | "on" | "off">(replay ? "off" : "ask");
  // True while the input sends no sound at all (unplugged, released after a failure).
  const [deaf, setDeaf] = useState(false);
  const [micError, setMicError] = useState("");
  // The replay follows the film (Commercial Cut): Alfonssette (B) answers first on every question.
  const [flow, setFlow] = useState<FlowState>(() => startFlow(0, replay ? "B" : "A"));
  const [glow, setGlow] = useState<Record<Slot, boolean>>({ A: false, B: false });
  // Each person's consent card: their language and their microphone choice (seat-consent.tsx).
  const [seats, setSeats] = useState<Record<Slot, SeatChoice>>(() => replay ? { A: { lang: replayLangs.A, mic: "skip" }, B: { lang: replayLangs.B, mic: "skip" } } : startSeats());
  const seatsRef = useRef(seats);
  useEffect(() => { seatsRef.current = seats; }, [seats]);
  // Board scene 04: the asking back at Q2 (lib/ask-back.ts). flow.turn stays as it is; only who is
  // speaking follows the phase.
  const [askBack, setAskBack] = useState<AskBack>(startAskBack);
  const askBackRef = useRef(askBack);
  useEffect(() => { askBackRef.current = askBack; }, [askBack]);
  const speaking = speakerNow(flow.turn, askBack);
  const speakingRef = useRef(speaking);
  useEffect(() => { speakingRef.current = speaking; }, [speaking]);
  // A caption is being read aloud: the recognizer stops meanwhile, so the voice isn't transcribed.
  const voiced = useSyncExternalStore(voicing.subscribe, voicing.get, voicing.server);
  // Whether this browser can transcribe at all (seat-consent.tsx says so on the cards if not).
  const hears = useSyncExternalStore(noSubscribe, hasBrowserRecognition, () => true);
  const voicedAt = useRef(0); // when the last spoken caption ended, so the quiet after it counts from then
  useEffect(() => { if (!voiced) voicedAt.current = Date.now(); }, [voiced]);
  const kindOf = useCallback((speaker: Slot) => askKind(askBackRef.current, speaker), []);
  // The replay's Pause (for filming): a paused caption doesn't fade.
  const [paused, setPaused] = useState(false);
  const captions = useLiveCaptions({ langs: { A: seats.A.lang, B: seats.B.lang }, topic: String(flow.index), translate: replay ? null : translateLive, speaking: glow.A || glow.B || paused, kindOf });
  const captionsRef = useRef(captions);
  useEffect(() => { captionsRef.current = captions; });
  const [meals, setMeals] = useState<Heard>(startHeard);
  const [listens, setListens] = useState<Heard>(startHeard);
  const [news, setNews] = useState<Heard>(startHeard); // Q3, the good news
  // Storyboard v3: the cue line after the meal question, the symbols drawn from what each person
  // said, the table's lines once the dish is out, and the steps of the naming (plate, bubbles, name).
  const [cue, setCue] = useState<string | null>(null);
  const [symbols, setSymbols] = useState<PlacedSymbol[]>([]);
  const [words, setWords] = useState<TableWords | null>(null);
  // Naming follows the dish straight away (Parth and Alfonssette, December 2: the plate-message and
  // story-bubble steps came out). The bubbles hold only the naming.
  const scene = "naming" as const;
  const [smallOk, setSmallOk] = useState(false); // someone on a phone chose to open the table anyway
  const upright = useMedia("(orientation: portrait)");
  const wide = useMedia("(orientation: landscape) and (min-width: 1000px)");
  const side = wide && !stacked; // the tall table turned on its side: seats at left and right
  const portrait = upright || side; // the tall table's layout, whichever way it's shown
  // How far each half is turned on screen, so a drag on a note is read in its person's own frame.
  const seatAngle = (seat: Slot) => (seat === "A" ? 180 : 0) + (side ? -90 : 0);
  const heardRef = useRef({ meals, news });
  useEffect(() => { heardRef.current = { meals, news }; });
  const cueRef = useRef<string | null>(null);
  // The replay's pause (below): the cue line's own timers wait for it too.
  const pausedRef = useRef(false);
  const [composition, setComposition] = useState<Job<Composition>>({ state: "idle" });
  const [name, setName] = useState<SharedName>(emptyName);
  // Board 10: Done comes on once both people have typed at least one letter of the name.
  const [namers, setNamers] = useState<Record<Slot, boolean>>({ A: false, B: false });
  const [moma, setMoma] = useState<MomaWork | null>(null);
  // The works after the first, swiped through beside the main frame (moma-more.tsx).
  const [momaMore, setMomaMore] = useState<MomaWork[]>([]);
  const [keep, setKeep] = useState<KeepState>({ state: "none" });
  const [replayDone, setReplayDone] = useState(false);
  const [mergedAt, setMergedAt] = useState(false);
  const [composeRequested, setComposeRequested] = useState(0);
  // The dish is started as soon as the meal question is answered (early), so it is ready when the
  // plates come together; at the naming it is only requested again if that early try didn't happen.
  const composeEarly = useRef(false);
  const composeStarted = useRef(-1); // the run token of the last dish request, so the early try never doubles it
  // Q4's last words are in once its recording has drained at the naming; the table's lines wait for that.
  const [q4Settled, setQ4Settled] = useState(false);
  const [ask, setAsk] = useState<Ask | null>(null);
  // The latest answers, so two Done presses in the same moment both count.
  const askRef = useRef(ask);
  useEffect(() => { askRef.current = ask; }, [ask]);
  const [earlier, setEarlier] = useState<SavedPlate[]>([]);
  const examplesShown = earlier.some((plate) => SAMPLE_RIMS.has(plate.id));
  const [clearing, setClearing] = useState(false);
  // Hidden cards (lib/table-manners.ts): one per seat at most, on top of that seat's pile.
  const [manners, setManners] = useState<Record<Slot, MannersCard | null>>({ A: null, B: null });
  const mannersRef = useRef(manners);
  const mannersLog = useRef(startManners());
  const [lastKept, setLastKept] = useState<string | null>(null);
  const [focusing, setFocusing] = useState(false); // another pair's plate is open at the centre // the plate the pair before left
  const run = useRef(0); // bumps on every reset, so late async work can tell it's stale
  // Leaving the page bumps it too: a turn still settling (enter) would otherwise reopen the microphone
  // after the table is gone, and a clearing table's timer would reset it.
  useEffect(() => () => { run.current += 1; }, []);
  // One id per encounter, so a save retried after a lost answer can't leave a second plate.
  const contribution = useRef(newId("contribution"));
  const flowRef = useRef(flow);
  const dishRef = useRef(false);
  const micRef = useRef(mic);
  const activity = useRef(0); // the last touch or voice, for the idle reset (set when the timer starts)
  const clearingRef = useRef(false);
  const keepRef = useRef<string | null>(null);
  const failedRef = useRef(false);
  const sharedSvg = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLDivElement>(null);
  // Sound heard on each seat's channel since the last finished phrase (see attribute()).
  const energy = useRef<[number, number]>([0, 0]);
  const stereoRef = useRef(false);
  useEffect(() => { stereoRef.current = snapshot.channelCount >= 2; }, [snapshot.channelCount]);

  const hosted = !!status?.hosted;
  // The online copy without a database keeps a kept plate on this screen only (and its picture for
  // seven days, for the QR code). With one, a kept plate is saved like on the table computer.
  const screenOnly = hosted && !status?.saves;
  // Online, a table that can't paint says so before anyone starts: Claude is off, or less is left than
  // a pair's calls are likely to need (two cents). Only before the first question.
  const resting = !replay && hosted && !!status && (!status.claude || status.budget.remaining < 0.02) && flow.index === 0;
  const index = flow.index;
  const note = NOTES[index] ?? null;
  const naming = index >= noteIndex("q5");
  const finished = index >= noteIndex("keep");
  const dish = composition.data;

  useEffect(() => { flowRef.current = flow; }, [flow]);
  // On a phone, a tiny tap of vibration when a turn passes to someone (where the browser allows it;
  // iPhones don't). Never in the self-playing replay, and never with reduced motion.
  useEffect(() => {
    if (scripted || !flow.turn) return;
    if (window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(14);
  }, [scripted, flow.turn, flow.index]);
  useEffect(() => { dishRef.current = !!dish; failedRef.current = composition.state === "error"; }, [dish, composition.state]);
  useEffect(() => { keepRef.current = keep.state === "saved" ? keep.plateId ?? null : null; }, [keep]);
  useEffect(() => { micRef.current = mic; }, [mic]);
  // Online, the ring starts with the example plates (labelled as examples) until pairs keep their own.
  useEffect(() => {
    if (replay) return;
    liveBackend.status().then((data) => {
      setStatus(data);
      if (data?.hosted) setEarlier((current) => withSamples(current.filter((plate) => !SAMPLE_RIMS.has(plate.id)), replayEarlierPlates));
    }).catch(() => setStatus(null));
  }, [replay]);
  // An empty list (the online copy, or a new table) never clears what is already shown.
  useEffect(() => { backend.listPlates().then((plates) => setEarlier((current) => plates.length ? withSamples(plates, current) : current)).catch(() => undefined); }, [backend]);

  // ---- Moving on ---------------------------------------------------------------------------------
  // On a spoken question, a turn the microphone hasn't caught can still be passed after 20 seconds,
  // so a quiet voice or the wrong input never locks someone in.
  const turnKey = `${flow.index}:${flow.turn ?? ""}`;
  const [patientFor, setPatientFor] = useState("");
  useEffect(() => {
    if (!flow.turn) return;
    const timer = window.setTimeout(() => setPatientFor(turnKey), 20_000);
    return () => window.clearTimeout(timer);
  }, [turnKey, flow.turn]);
  const context: SlideContext = {
    // The safety net holds only while the microphone can hear: after a failure, or with no input at
    // all, notes slide freely rather than lock the pair in.
    micOn: (mic === "on" && !snapshot.failure && !deaf) || replay,
    patient: patientFor === turnKey,
    nameReady: nameText(name).length > 0 && !unkindName(nameText(name)) && namers.A && namers.B,
    // The naming note waits for the dish; the keep note only exists where plates can be kept.
    gate: (current) => current.key === "q5" ? !!dish : true,
  };
  const contextRef = useRef(context);
  useEffect(() => { contextRef.current = context; });

  // ---- Hidden cards --------------------------------------------------------------------------------
  useEffect(() => { mannersRef.current = manners; }, [manners]);
  // For staff, on this computer only: the kind of card and the time. The replay leaves no record.
  const record = useCallback((kind: MannersKind) => {
    if (replay) return;
    try {
      const log: MannersEntry[] = JSON.parse(window.localStorage.getItem(MANNERS_KEY) ?? "[]");
      window.localStorage.setItem(MANNERS_KEY, JSON.stringify([...log, { kind, at: new Date().toISOString() }].slice(-200)));
    } catch { /* storage blocked: the card still shows */ }
  }, [replay]);
  const raise = useCallback((kind: MannersKind, seats: Slot[]) => {
    const now = Date.now();
    if (!mayShow(mannersLog.current, kind, now)) return;
    mannersLog.current = noteShown(mannersLog.current, kind, now);
    const card: MannersCard = { kind, text: MANNERS_TEXT[kind], seats };
    setManners((current) => ({ A: seats.includes("A") ? card : current.A, B: seats.includes("B") ? card : current.B }));
    record(kind);
  }, [record]);
  const raiseRef = useRef(raise);
  useEffect(() => {
    raiseRef.current = raise;
    // Development only: lets the cards be checked without two people talking over each other.
    if (process.env.NODE_ENV !== "production") (window as unknown as { ourTableRaise?: typeof raise }).ourTableRaise = raise;
  });
  const dismissCard = (seat: Slot) => { activity.current = Date.now(); setManners((current) => ({ ...current, [seat]: null })); };

  // A name that would be unkind to leave on the table can't be kept; the card asks for another.
  const nameNow = nameText(name);
  const nameBad = nameNow.length > 0 && unkindName(nameNow);
  // It stays up until the name changes; there is nothing to slide away.
  useEffect(() => { if (nameBad) record("name"); }, [nameBad, record]);

  // ---- Storyboard v3: symbols and the cue line ------------------------------------------------------
  // Symbols from one person's story are drawn on the other person's side, facing them, one by one.
  const placeSymbols = useCallback((found: TableSymbol[], token: number, note: "q2" | "q3") => {
    found.forEach((symbol, i) => window.setTimeout(() => {
      if (token !== run.current) return;
      setSymbols((current) => {
        // Each thing once, up to four per person per question, while there's room on their side.
        if (current.some((item) => item.seat === symbol.seat && sameWord(item.word, symbol.word))) return current;
        if (current.filter((item) => item.seat === symbol.seat && item.note === note).length >= SYMBOLS_PER_ANSWER) return current;
        const side = current.filter((item) => item.seat === symbol.seat).length;
        if (side >= SYMBOL_SPOTS.length) return current;
        return [...current, { ...symbol, note, key: `${symbol.seat}-${symbol.word}-${current.length}`, spot: side, tilt: Math.round(Math.random() * 40 - 20), size: 60 + Math.round(Math.random() * 30) }];
      });
    }, 500 * (i + 1)));
  }, []);
  // One request for symbols. A failed one is tried once more after a moment with the same request id,
  // so an answer the server did finish isn't paid for twice. If that fails too, staff see why.
  const [symbolTrouble, setSymbolTrouble] = useState("");
  // A recorded question where the microphone hears voices but no words come back (see below).
  const [noWords, setNoWords] = useState(false);
  const voiceAt = useRef(0); // the last time either channel was loud enough to glow
  const wordsAt = useRef(0); // the last time the recognizer returned any words
  const listen = useCallback((body: ListenRequest, token: number) => backend.listen(body)
    .catch((first: Error & { status?: number }) => {
      // Only a dropped connection or a server error is worth a second try; a refusal (nothing heard,
      // the visitor or spending limit) would only count against the limit again.
      if (first.status && first.status < 500) throw first;
      return new Promise((resolve) => window.setTimeout(resolve, 2000));
    }).then((value) => {
      if (value) return value as Listening;
      if (token !== run.current) throw new Error("stale");
      return backend.listen(body);
    })
    .then((result) => { if (token === run.current) setSymbolTrouble(""); return result; })
    .catch((error: Error) => {
      if (token === run.current && error.message !== "stale") setSymbolTrouble(`Symbols didn't arrive: ${error.message}`);
      throw error;
    }), [backend]);
  // Storyboard 04–05: while someone talks, each few finished phrases go to Claude, and the things it
  // picks are drawn about half a second later. The whole answer is asked again as the question ends,
  // for anything missed (the replay, which has no phrases, uses only that).
  const spoken = useRef<{ note: string; phrases: Phrases }>({ note: "", phrases: startPhrases() });
  const liveSymbols = useCallback((note: "q2" | "q3", said: Record<Slot, string[]>) => {
    if (spoken.current.note !== note) spoken.current = { note, phrases: startPhrases() };
    const token = run.current;
    for (const seat of SEATS) {
      if (!said[seat].length) continue;
      const { state, ask: text } = gatherPhrase(spoken.current.phrases, seat, said[seat].join(" "), SYMBOLS_PER_ANSWER);
      spoken.current.phrases = state;
      if (!text) continue;
      listen({ requestId: newId("listen"), note, textA: seat === "A" ? text : "", textB: seat === "B" ? text : "" }, token)
        .then((result) => { if (token === run.current) placeSymbols(result.symbols.filter((item) => item.seat === seat), token, note); })
        .catch(() => undefined);
    }
  }, [listen, placeSymbols]);
  const liveSymbolsRef = useRef(liveSymbols);
  useEffect(() => { liveSymbolsRef.current = liveSymbols; });
  // What each person said for a question, once its stream has closed, goes to Claude for the symbols
  // (and the cue line after the meal question). Nothing heard, nothing asked.
  const listenTo = useCallback((note: "q2" | "q3", token: number, settled: Promise<unknown>) => {
    void settled.then(() => new Promise((resolve) => window.setTimeout(resolve, 500))).then(() => {
      if (token !== run.current) return null;
      const heard = note === "q2" ? heardRef.current.meals : heardRef.current.news;
      const textA = heardText(heard, "A"), textB = heardText(heard, "B");
      if (textA.length < 3 && textB.length < 3) return null;
      return listen({ requestId: newId("listen"), note, textA, textB }, token);
    }).then((result) => {
      if (!result || token !== run.current) return;
      if (note === "q2" && result.cue) cueRef.current = result.cue;
      placeSymbols(result.symbols, token, note);
    }).catch(() => undefined);
  }, [listen, placeSymbols]);
  // Storyboard 06: a cue line at the centre of the table (two copies, one turned). It waits a few
  // seconds for Claude's line and otherwise says the plain one.
  // Time passes for it only while a replay isn't paused, so a paused replay keeps the line up.
  const showCue = useCallback((token: number) => {
    cueRef.current = null;
    let waited = 0, shown = -1;
    const tick = () => {
      if (token !== run.current) return;
      if (shown < 0) {
        if (cueRef.current || waited >= 3500) { setCue(cueRef.current ?? CUE_FALLBACK); shown = 0; }
      } else if (shown >= 2800) { setCue(null); return; }
      if (!pausedRef.current) { if (shown < 0) waited += 200; else shown += 200; }
      window.setTimeout(tick, 200);
    };
    tick();
  }, []);

  // What happens as both seats arrive at a note.
  const enter = useCallback((next: number, token: number) => {
    const key = NOTES[next]?.key;
    // Q2, Q3 and Q4 are each one stream (Q3 uses the meal_b turn, which this table doesn't otherwise use).
    // Q1 is listened to for the captions only (turnFor).
    let settled: Promise<unknown> = Promise.resolve();
    if (mic === "on" && (key === "q1" || key === "q2" || key === "q3" || key === "q4")) {
      settled = key === "q1" ? Promise.resolve() : capture.finishTurn();
      void settled.then(() => {
        if (token !== run.current) return;
        energy.current = [0, 0]; // only sound from this question counts towards who said what
        void capture.startTurn(turnFor(key), "A");
      });
    }
    // As the meal question ends: its symbols and the cue line. As the good news ends: its symbols.
    if (key === "q3") {
      listenTo("q2", token, settled); showCue(token);
      void settled.then(() => {
        // Skipped if the pair (or staff's key) already reached the naming, which asks for the dish itself.
        if (token !== run.current || composeStarted.current === token || flowRef.current.index >= noteIndex("q5")) return;
        composeEarly.current = true; setComposeRequested((n) => n + 1);
      });
    }
    if (key === "q4") listenTo("q3", token, settled);
    if (key === "q5") {
      setMergedAt(true);
      const finishing = mic === "on" ? capture.finishTurn() : Promise.resolve("");
      void finishing.then(() => { if (token === run.current) { composeEarly.current = false; setQ4Settled(true); setComposeRequested((n) => n + 1); } });
    }
  }, [capture, mic, listenTo, showCue]);

  // One seat slides. When both have, the pair moves on once the second note has flown off.
  const commitSlide = useCallback((seat: Slot) => {
    if (mannersRef.current[seat]) return; // a hidden card is on top of this seat's pile
    const current = flowRef.current;
    const next = slide(current, seat, contextRef.current);
    if (next === current) return;
    // The ref moves at once, so two people pressing in the same moment both count (React's state
    // would only catch up on the next render, and the second press would undo the first).
    if (next.index === current.index) { flowRef.current = next; setFlow(next); return; }
    const token = run.current;
    flowRef.current = { ...current, slid: { A: true, B: true } };
    setFlow(flowRef.current);
    // If the hidden key moved the pair on during the 320 ms, it has already done this.
    window.setTimeout(() => { if (token !== run.current || flowRef.current.index !== current.index) return; flowRef.current = next; setFlow(next); enter(next.index, token); }, 320);
  }, [enter]);

  const reset = useCallback(() => {
    run.current += 1;
    contribution.current = newId("contribution");
    setFlow(startFlow(0, replay ? "B" : "A")); setGlow({ A: false, B: false }); setMeals(startHeard()); setListens(startHeard());
    setPatientFor(""); // the 20-second pass is this pair's: the next pair's same turn waits its own 20 seconds
    composeEarly.current = false; setQ4Settled(false); setComposition({ state: "idle" }); setName(emptyName()); setNamers({ A: false, B: false }); setMoma(null); setMomaMore([]); setKeep({ state: "none" }); setMergedAt(false);
    setAsk(null); setClearing(false); setLastKept(null); setReplayDone(false);
    setManners({ A: null, B: null }); mannersLog.current = startManners();
    setNews(startHeard()); setCue(null); setSymbols([]); setWords(null); cueRef.current = null;
    spoken.current = { note: "", phrases: startPhrases() };
    setSymbolTrouble(""); setNoWords(false);
    askBackRef.current = startAskBack(); setAskBack(askBackRef.current);
    // Each new pair chooses on their own consent cards; the microphone stays open meanwhile.
    captionsRef.current.clear();
    if (!replay) setSeats((current) => ({ A: { ...current.A, mic: null }, B: { ...current.B, mic: null } }));
    if (mic === "on") void capture.stopAll().then(() => capture.prepare()).catch(() => setMic("off"));
  }, [capture, mic, replay]);

  // Clearing a finished table: a kept plate shrinks into the first place in the ring while the others
  // move along; a plate nobody kept is cleared away. Then the settings come back for the next pair.
  const clearTable = useCallback((then?: () => void) => {
    if (clearingRef.current) return;
    clearingRef.current = true;
    const token = run.current;
    setClearing(true);
    const left = keepRef.current;
    window.setTimeout(() => { clearingRef.current = false; if (token !== run.current) return; reset(); setLastKept(left); then?.(); }, CLEAR_MS);
  }, [reset]);

  // Parth's hidden key (a presentation clicker sends Page Down or the right arrow): move both seats on.
  const hiddenKey = useCallback(() => {
    // Not while staff are still setting up the microphone.
    if (micRef.current === "ask" || micRef.current === "opening" || micRef.current === "check") return;
    // Nor while a new pair's consent cards are up.
    if (!bothChose(seatsRef.current)) return;
    // A hidden card up: the first press clears it, so staff can step in without skipping a question.
    if (mannersRef.current.A || mannersRef.current.B) { setManners({ A: null, B: null }); return; }
    const current = flowRef.current;
    if (current.index >= NOTES.length - 1) { clearTable(); return; }
    // With no dish yet there is nothing to name: a failed dish clears the table, otherwise wait.
    if (current.index === noteIndex("q5") && !dishRef.current) { if (failedRef.current) reset(); return; }
    const next = advance(current);
    flowRef.current = next; setFlow(next); enter(next.index, run.current);
  }, [enter, reset, clearTable]);
  useEffect(() => {
    if (scripted) return; // the replay's own keys move between scenes; driven by hand, the clicker works
    const onKey = (event: KeyboardEvent) => { if (event.key === "PageDown" || event.key === "ArrowRight") { event.preventDefault(); hiddenKey(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hiddenKey, scripted]);

  // ---- Microphone, glow and who said what -------------------------------------------------------
  const allowMic = async () => {
    setMic("opening"); setMicError("");
    try {
      capture.setEngine("browser");
      await capture.prepare();
      setMic("check");
    } catch {
      setMicError("The microphone didn't open. The notes still work; nothing will be transcribed.");
      setMic("off");
    }
  };
  // Each seat's consent card. Once both have chosen: the microphone opens if either allowed it (then
  // staff's check, as before); if neither did, the table runs without it.
  const chooseLang = (seat: Slot, lang: SeatChoice["lang"]) => setSeats((current) => current[seat].mic ? current : { ...current, [seat]: { ...current[seat], lang } });
  const chooseMic = (seat: Slot, choice: "allow" | "skip") => {
    const next = { ...seatsRef.current, [seat]: { ...seatsRef.current[seat], mic: choice } };
    seatsRef.current = next;
    setSeats(next);
    if (!bothChose(next)) return;
    if (!anyAllowed(next)) { if (mic !== "off") void capture.stopAll(); setMic("off"); return; }
    if (mic !== "on") void allowMic();
  };
  // Live captions: the recognizer listens in the language of whoever's turn it is, and not at all
  // for someone who chose to go without the microphone.
  // While a caption is read aloud the recognizer stops (spoken-caption.ts), so the voice isn't taken
  // for the next person's words; words said over it are not transcribed.
  useEffect(() => {
    if (mic !== "on" || !speaking) return;
    void capture.listenIn(voiced ? null : listenLang(seats, speaking));
  }, [mic, speaking, voiced, seats, capture]);

  // Board scene 04, live: at Q2, once the first person has handed the turn on, the second asks one
  // question back before telling their own meal. Only with both microphones allowed (the phases are
  // told apart by voices and pauses); otherwise the turn goes on as before.
  const q2Ask = NOTES[flow.index]?.key === "q2" && flow.turn === "B" && flow.slid.A && !flow.slid.B;
  useEffect(() => {
    if (replay || mic !== "on" || !q2Ask || askBackRef.current.phase !== "off") return;
    if (seats.A.mic !== "allow" || seats.B.mic !== "allow") return;
    askBackRef.current = askFrom("B", Date.now());
    setAskBack(askBackRef.current);
  }, [replay, mic, q2Ask, seats]);
  const asking = askBack.phase === "ask" || askBack.phase === "answer";
  useEffect(() => {
    if (replay || !asking) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      const quietFor = now - Math.max(voiceAt.current, voicedAt.current, captionsRef.current.lastAt);
      const next = askTick(askBackRef.current, now, quietFor, voicing.get());
      if (next !== askBackRef.current) { askBackRef.current = next; setAskBack(next); }
    }, 250);
    return () => window.clearInterval(timer);
  }, [replay, asking]);
  // A new question closes the exchange.
  useEffect(() => {
    if (askBackRef.current.phase === "off") return;
    askBackRef.current = startAskBack();
    setAskBack(askBackRef.current);
  }, [flow.index]);

  useEffect(() => {
    // The plates glow during staff's check too, behind the overlay.
    if (mic !== "on" && mic !== "check") return;
    let frame = 0;
    const loud: Record<Slot, number> = { A: 0, B: 0 };
    const shown: Record<Slot, boolean> = { A: false, B: false };
    // How loud each seat is, smoothed, as --level-a and --level-b (0 to 1): the glow swells with the voice.
    const level = [0, 0], written = [-1, -1];
    let silentSince = 0, wasDeaf = false;
    let overlap = startOverlap(), lastFrame = 0;
    const tick = (now: number) => {
      const levels = capture.levels();
      // Talking over each other: only with a split (two-channel) receiver, and only on a spoken note.
      const dt = lastFrame ? Math.min(100, now - lastFrame) : 16;
      lastFrame = now;
      const talkingNote = NOTES[flowRef.current.index]?.spoken && !(flowRef.current.slid.A || flowRef.current.slid.B);
      if (mic === "on" && stereoRef.current && talkingNote) {
        const step = overlapStep(overlap, levels[0], levels[1], dt);
        overlap = step.state;
        if (step.over) raiseRef.current("over", ["A", "B"]);
      } else overlap = startOverlap();
      const dead = !levels.some(Number.isFinite);
      silentSince = dead ? silentSince || now : 0;
      const isDeaf = dead && now - silentSince > 2000;
      if (isDeaf !== wasDeaf) { wasDeaf = isDeaf; setDeaf(isDeaf); }
      SEATS.forEach((seat, i) => {
        const db = levels[i];
        const target = Number.isFinite(db) ? Math.max(0, Math.min(1, (db + 55) / 30)) : 0;
        level[i] += (target - level[i]) * (target > level[i] ? 0.35 : 0.08);
        if (Math.abs(level[i] - written[i]) > 0.01) {
          written[i] = level[i];
          mainRef.current?.style.setProperty(`--level-${seat.toLowerCase()}`, level[i].toFixed(3));
        }
        if (Number.isFinite(db) && db > -70) energy.current[i] += Math.pow(10, db / 10);
        if (db > GLOW_DB) { loud[seat] = now; activity.current = Date.now(); voiceAt.current = Date.now(); }
        const on = now - loud[seat] < GLOW_HOLD_MS && loud[seat] > 0;
        // Someone already talking when a new note arrives counts as heard for it too.
        const flowNow = flowRef.current;
        if (on && NOTES[flowNow.index]?.spoken && !flowNow.heard[seat]) setFlow((current) => NOTES[current.index]?.spoken ? hear(current, seat) : current);
      });
      // Only one plate glows: the person speaking. When both channels are loud (one microphone hears
      // everyone), the plate already glowing keeps it; otherwise the louder channel wins.
      const want = SEATS.map((seat) => now - loud[seat] < GLOW_HOLD_MS && loud[seat] > 0);
      let pick: Slot | null = want[0] && !want[1] ? "A" : want[1] && !want[0] ? "B" : null;
      if (want[0] && want[1]) pick = shown.A && !shown.B ? "A" : shown.B && !shown.A ? "B" : (Number.isFinite(levels[0]) ? levels[0] : -Infinity) >= (Number.isFinite(levels[1]) ? levels[1] : -Infinity) ? "A" : "B";
      SEATS.forEach((seat) => {
        const on = pick === seat;
        if (on !== shown[seat]) {
          shown[seat] = on;
          setGlow((current) => ({ ...current, [seat]: on }));
        }
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); setDeaf(false); };
  }, [capture, mic]);

  // Keep listening for the whole question. The recorder stops itself after three minutes of a turn,
  // and the recognizer can drop; neither shows on this table, so it starts again (keeping every
  // phrase so far) while a recorded question is open. A failure is cleared first, at most a few times.
  const recovering = useRef(0);
  const recordingNote = note?.record && !(flow.slid.A && flow.slid.B) ? note.key : null;
  const listeningNote = recordingNote ?? (note?.key === "q1" && !(flow.slid.A && flow.slid.B) ? "q1" : null); // Q1: captions only
  useEffect(() => {
    if (mic !== "on" || !listeningNote) { recovering.current = 0; return; }
    const turn = turnFor(listeningNote);
    if (snapshot.state === "off" && snapshot.turn === turn) { void capture.startTurn(turn, "A"); return; }
    if (snapshot.failure && recovering.current < 3) {
      recovering.current += 1;
      // The words heard before the failure were already given to their seats.
      void capture.reset().then(() => capture.prepare()).then(() => capture.startTurn(turn, "A")).catch(() => undefined);
    }
  }, [mic, listeningNote, snapshot.state, snapshot.turn, snapshot.failure, capture]);

  // Nothing on the table shows the transcript, so a recognizer that hears nothing (a browser whose
  // speech service doesn't answer, or the Mac's input set to another microphone) would look like a
  // working table with no symbols. When a recorded question has had voices for a while and no words
  // at all, staff see a line saying so.
  useEffect(() => { if (snapshot.interim) wordsAt.current = Date.now(); }, [snapshot.interim]);
  useEffect(() => {
    if (mic !== "on" || !recordingNote) return;
    const since = Date.now();
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNoWords(now - since > NO_WORDS_MS && wordsAt.current < since && voiceAt.current > since + 3000);
    }, 2000);
    // The line goes when the question does, so it never stays up through the naming.
    return () => { window.clearInterval(timer); setNoWords(false); };
  }, [mic, recordingNote]);

  // Each finished phrase goes to the seat whose channel carried more sound while it was spoken.
  const processed = useRef<{ turn: string | null; count: number }>({ turn: null, count: 0 });
  useEffect(() => {
    if (processed.current.turn !== snapshot.turn) processed.current = { turn: snapshot.turn, count: 0 };
    const fresh = snapshot.segments.slice(processed.current.count);
    if (!fresh.length || !snapshot.turn) return;
    processed.current.count = snapshot.segments.length;
    wordsAt.current = Date.now();
    const spent = energy.current;
    energy.current = [0, 0];
    // Taking turns, everything said belongs to the person whose turn it is; otherwise the louder
    // channel decides (attribute()).
    // During the asking back at Q2, the person answering speaks (lib/ask-back.ts).
    const turnSeat = speakingRef.current;
    if (turnSeat && fresh.length) {
      const next = heardIn(askBackRef.current, turnSeat);
      if (next !== askBackRef.current) { askBackRef.current = next; setAskBack(next); }
    }
    const assign = (heard: Heard, text: string): Heard => {
      if (!turnSeat) return attribute(heard, text, spent, Date.now());
      // Someone who chose to go without the microphone is never given words (the recognizer is
      // paused on their turn; this catches the last words of the turn before as it drains).
      if (seatsRef.current[turnSeat].mic !== "allow") return heard;
      const words = text.trim();
      return words ? { ...heard, [turnSeat]: [...heard[turnSeat], words], lastAt: Date.now() } : heard;
    };
    if (snapshot.turn === "meal_a" || snapshot.turn === "meal_b") {
      // The meal and good-news answers: attribute each phrase here, so its seat is known for the symbols.
      const key = snapshot.turn === "meal_a" ? "meals" : "news";
      let heard = heardRef.current[key];
      const said: Record<Slot, string[]> = { A: [], B: [] };
      for (const segment of fresh) {
        const next = assign(heard, segment.text);
        if (next === heard) continue;
        said[next.A.length > heard.A.length ? "A" : "B"].push(segment.text);
        heard = next;
      }
      heardRef.current = { ...heardRef.current, [key]: heard };
      (key === "meals" ? setMeals : setNews)(heard);
      liveSymbolsRef.current(snapshot.turn === "meal_a" ? "q2" : "q3", said);
    } else if (snapshot.turn === "listening_a") setListens((current) => fresh.reduce((heard, segment) => assign(heard, segment.text), current));
    // Live captions: on a spoken question, each phrase goes to the other person's card, translated
    // (Q1's words, under listening_b, are used for nothing else).
    if (turnSeat && NOTES[flowRef.current.index]?.spoken && seatsRef.current[turnSeat].mic === "allow") {
      for (const segment of fresh) captionsRef.current.heard(turnSeat, segment.text);
    }
    // Words aimed at the other person bring the kindness card to both plates. Nothing is kept.
    if (fresh.some((segment) => unkind(segment.text))) raiseRef.current("unkind", ["A", "B"]);
  }, [snapshot.segments, snapshot.turn]);

  // ---- The dish --------------------------------------------------------------------------------
  useEffect(() => {
    if (!composeRequested) return;
    const token = run.current;
    const early = composeEarly.current;
    composeEarly.current = false;
    if (early && composeStarted.current === token) return;
    // Already made (or on its way) from the early try: nothing more to ask for.
    if (!early && (composition.state === "pending" || composition.state === "ready")) return;
    // What stayed with each listener travels with the memory it came from (storyboard frame 07). Only a
    // dish made at the naming (the early try failed or was skipped) has it; the early dish has the meals.
    const told = (seat: Slot) => ask?.done[seat] ? nameText(ask.text[seat]) : heardText(meals, seat);
    // The server takes 2,500 characters a turn; a long talker's meal is shortened here first, so what
    // stayed with the listener still fits after it.
    const memory = (seat: Slot, listener: Slot) => {
      const stayed = clipWords(heardText(listens, listener), 600);
      return stayed ? `${clipWords(told(seat), 1800)}\nWhat stayed with the other person: ${stayed}` : clipWords(told(seat), 2400);
    };
    const missing = SEATS.filter((seat) => told(seat).length < 3);
    // The early try never interrupts the questions: a meal the microphone missed is asked for at the naming.
    if (early && missing.length) return;
    if (missing.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- asking for what the microphone missed
      setAsk({ seats: missing, text: { A: emptyName(), B: emptyName() }, done: { A: false, B: false } });
      setComposition({ state: "idle" });
      return;
    }
    const mealA = memory("A", "B"), mealB = memory("B", "A");
    composeStarted.current = token;
    setComposition({ state: "pending" });
    backend.compose({ requestId: newId("compose"), mealA, mealB })
      .then((data) => { if (token === run.current) setComposition({ state: "ready", data }); })
      .catch((error: Error & { status?: number }) => {
        if (token !== run.current) return;
        // An early try that fails stays quiet: the naming asks again (at once, if it is already there).
        if (early) {
          setComposition({ state: "idle" });
          if (flowRef.current.index >= noteIndex("q5")) setComposeRequested((n) => n + 1);
          return;
        }
        setComposition({ state: "error", error: error.message, final: error.status === 402 });
      });
    // meals and listens are read once, when the request is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composeRequested, backend]);

  // Storyboard v3: once the dish is out, the table's lines (plate messages, bubbles, ingredients).
  // The dish may be ready during Q3; these lines wait for the plates to come together, so they can
  // use the good news and what stayed with each person.
  useEffect(() => {
    if (!dish || !q4Settled) return;
    const token = run.current;
    const text = (heard: Heard, seat: Slot) => heardText(heard, seat);
    // A meal typed because the microphone missed it counts as what was said.
    const typedMeal = (seat: Slot) => askRef.current?.done[seat] ? nameText(askRef.current.text[seat]) : "";
    const fallback: TableWords = {
      messages: { A: "Someone listened. That counts.", B: "Someone listened. That counts." }, signature: "Two stories. One table.",
      bubble: { link: "Two stories, so one plate.", dish: dish.components.map((item) => item.label).join(" with "), why: "One plate, because you listened to each other." },
      ingredients: dish.components.map((item) => item.label).join(" · "),
    };
    backend.words({
      requestId: newId("words"), mealA: typedMeal("A") || text(meals, "A"), mealB: typedMeal("B") || text(meals, "B"), newsA: text(news, "A"), newsB: text(news, "B"),
      listeningA: text(listens, "A"), listeningB: text(listens, "B"),
      components: dish.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
    }).then((data) => { if (token === run.current) setWords(data); })
      .catch(() => { if (token === run.current) setWords(fallback); });
    // The answers are read once, when the dish is out on the merged table.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dish, q4Settled, backend]);

  // What each said, in their words (the meal, the good news, what stayed with them), for the MoMA search
  // and so its connections can quote one of them.
  const saidRef = useRef<{ slot: Slot; text: string }[]>([]);
  useEffect(() => { saidRef.current = (["A", "B"] as Slot[]).flatMap((slot) => [heardText(meals, slot), heardText(news, slot), heardText(listens, slot)].filter(Boolean).map((text) => ({ slot, text }))); });
  // The MoMA work for the finished card: live search, or the dated snapshot offline. There is always one:
  // if the search fails or finds nothing, a stored work chosen by the stories' mood stands in.
  useEffect(() => {
    if (!dish) return;
    const token = run.current;
    const terms = dish.collection_search_terms;
    const moods = dish.mood ?? [];
    // The replay's plate is the one the stored lines were written for, so only it keeps them.
    const stored = () => storedWork((momaSnapshot as MomaSnapshot).works, terms, moods, { keepLines: replay });
    if (replay || !status?.moma) {
      // The replay shows the three works Alfonssette and Parth chose (replay-works.ts), newest first (the
      // board: the first works are art of our time). Offline, the one stored work for the plate.
      const year = (work: MomaWork) => Number(/\d{4}/.exec(work.date)?.[0] ?? 0);
      const ordered = replay ? [...REPLAY_WORKS].sort((a, b) => year(b) - year(a)) : [];
      const first = replay ? ordered[0] ?? stored() : stored();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the snapshot answers at once
      setMoma(first);
      setMomaMore(replay ? ordered.filter((work) => work.objectNumber !== first?.objectNumber) : []);
      return;
    }
    const searches = terms.map((term) => ({ term, component_id: dish.components.find((item) => item.label.toLowerCase().includes(term))?.id ?? "" }));
    fetch("/api/live/moma", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestId: newId("moma"), searches, moods, components: dish.components.map(({ id, label }) => ({ id, label })), combination: dish.combination_explanation, origins: dish.origins, said: saidRef.current }),
    }).then((response) => response.ok ? response.json() : null)
      .then((data: { works?: MomaWork[] } | null) => { if (token === run.current) { setMoma(data?.works?.[0] ?? stored()); setMomaMore(data?.works?.slice(1, 4) ?? []); } })
      .catch(() => { if (token === run.current) setMoma(stored()); });
  }, [dish, replay, status?.moma]);

  // ---- Keeping it --------------------------------------------------------------------------------
  const kept = index >= NOTES.length;
  useEffect(() => {
    if (!kept || !dish || keep.state !== "none") return;
    const token = run.current;
    if (screenOnly) {
      const local: SavedPlate = {
        id: newId("on-screen"), saved_at: new Date().toISOString(), consent: "both_seats_agreed_on_screen",
        ...(nameText(name) ? { name: nameText(name) } : {}),
        components: dish.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
        shapes: dish.shapes, origins: dish.origins, combination_explanation: dish.combination_explanation, traces: [], motifs: [],
      };
      // eslint-disable-next-line react-hooks/set-state-in-effect -- kept on this screen only
      setEarlier((current) => [local, ...current]);
      setKeep({ state: "saved", keepsake: null, plateId: local.id });
      // The phone link: the host keeps only the dish's picture and its name, for seven days.
      const svg = sharedSvg.current?.querySelector("svg");
      if (svg) dishPng(svg, 768).then((png) => backend.keep({ plateId: local.id, png, ...(nameText(name) ? { name: nameText(name) } : {}) }))
        .then((keepsake) => { if (token === run.current && keepsake) setKeep((current) => current.plateId === local.id ? { ...current, keepsake } : current); })
        .catch(() => undefined);
      return;
    }
    setKeep({ state: "saving" });
    backend.savePlate({
      contributionId: contribution.current, agreement: "both_seats", saveTicket: dish.save_ticket,
      plate: {
        ...(nameText(name) ? { name: nameText(name) } : {}),
        components: dish.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
        shapes: dish.shapes, origins: dish.origins, combination_explanation: dish.combination_explanation, traces: [], motifs: [],
      },
    }).then(({ plate }) => {
      if (token !== run.current) return;
      // The plate is kept the moment it's saved; the phone link is extra and may fail on its own.
      setKeep({ state: "saved", keepsake: null, plateId: plate.id });
      backend.listPlates().then((plates) => { if (token === run.current) setEarlier((current) => withSamples(plates, current)); }).catch(() => undefined);
      const svg = sharedSvg.current?.querySelector("svg");
      if (!svg) return;
      dishPng(svg, 1024).then((png) => backend.keep({ plateId: plate.id, png }))
        .then((keepsake) => { if (token === run.current && keepsake) setKeep((current) => current.plateId === plate.id ? { ...current, keepsake } : current); })
        .catch(() => undefined);
    }).catch((error: Error) => { if (token === run.current) setKeep({ state: "error", error: error.message }); });
    // The name is read once, as both keep the plate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept, dish, keep.state, backend, screenOnly]);

  // The last movement (storyboard 10): once both keep the plate, it moves into its place among the
  // earlier plates after a little while (time to read it, or scan the QR code), and the table is set
  // for the next pair. The replay does this sooner on its own.
  useEffect(() => {
    if (scripted || keep.state !== "saved" || !finished || clearing) return;
    const timer = window.setTimeout(() => clearTable(), 20_000);
    return () => window.clearTimeout(timer);
  }, [scripted, keep.state, finished, clearing, clearTable]);

  // ---- Idle: a finished table clears itself after a quiet spell; any table after a longer one. ------
  useEffect(() => {
    // Before anyone has slid a note the table is at rest, unless one seat has answered its consent card
    // and the other hasn't: someone who answered and walked away would leave their answer for the next
    // person at that seat, so a half-answered pair of cards is cleared after the same quiet spell.
    const halfChosen = !seats.A.mic !== !seats.B.mic;
    if (replay || (index === 0 && !flow.slid.A && !flow.slid.B && !halfChosen)) return;
    activity.current = Date.now();
    const touch = () => { activity.current = Date.now(); };
    const limit = (finished || (index === 0 && halfChosen) ? idleSeconds : Math.max(idleSeconds, 480)) * 1000;
    window.addEventListener("pointerdown", touch);
    const timer = window.setInterval(() => { if (Date.now() - activity.current > limit) { if (finished) clearTable(); else reset(); } }, 1000);
    return () => { window.clearInterval(timer); window.removeEventListener("pointerdown", touch); };
  }, [replay, index, flow.slid.A, flow.slid.B, finished, idleSeconds, reset, clearTable, seats.A.mic, seats.B.mic]);

  // ---- Naming ---------------------------------------------------------------------------------
  const onKey = useCallback((seat: Slot, action: KeyAction) => {
    if (action.type === "letter") setNamers((current) => current[seat] ? current : { ...current, [seat]: true });
    setName((current) => action.type === "letter" ? typeLetter(current, seat, action.ch)
      : action.type === "space" ? (current.letters[current.cursor[seat] - 1]?.ch === " " || current.cursor[seat] === 0 ? current : typeLetter(current, seat, " "))
        : action.type === "delete" ? deleteLetter(current, seat) : moveCursor(current, seat, action.delta));
  }, []);

  const onMemoryKey = useCallback((seat: Slot, action: KeyAction) => {
    setAsk((current) => {
      if (!current) return current;
      const text = current.text[seat];
      const next = action.type === "letter" ? typeLetter(text, seat, action.ch, MEMORY_MAX)
        : action.type === "space" ? (text.letters[text.cursor[seat] - 1]?.ch === " " || text.cursor[seat] === 0 ? text : typeLetter(text, seat, " ", MEMORY_MAX))
          : action.type === "delete" ? deleteLetter(text, seat) : moveCursor(text, seat, action.delta);
      return { ...current, text: { ...current.text, [seat]: next } };
    });
  }, []);
  const memoryDone = (seat: Slot) => {
    const current = askRef.current;
    if (!current || current.done[seat]) return;
    if (unkind(nameText(current.text[seat]))) raise("unkind", ["A", "B"]);
    const next = { ...current, done: { ...current.done, [seat]: true } };
    askRef.current = next;
    setAsk(next);
    if (next.seats.every((item) => next.done[item])) setComposeRequested((n) => n + 1);
    // The microphone missed this meal, so its symbols come from the typed words instead.
    const typed = nameText(current.text[seat]);
    const token = run.current;
    listen({ requestId: newId("listen"), note: "q2", textA: seat === "A" ? typed : "", textB: seat === "B" ? typed : "" }, token)
      .then((result) => { if (token === run.current) placeSymbols(result.symbols.filter((item) => item.seat === seat), token, "q2"); })
      .catch(() => undefined);
  };

  // ---- The replay ------------------------------------------------------------------------------
  // For filming, the replay can pause, and replay the scene it is in. Replaying a scene clears the
  // table and runs the script quickly, hidden, up to that scene's start, then plays it at its pace.
  const replayActions = useRef({ commitSlide, onKey, clearTable, dish: !!dish, scene });
  useEffect(() => { replayActions.current = { commitSlide, onKey, clearTable, dish: !!dish, scene }; });
  useEffect(() => {
    pausedRef.current = paused;
    const synth = typeof window === "undefined" ? undefined : window.speechSynthesis;
    if (paused) synth?.pause(); else synth?.resume();
  }, [paused]);
  const [replayScene, setReplayScene] = useState(0);
  // The key the replay's finger is on, shown pressed on that seat's keyboard.
  const [pressedKey, setPressedKey] = useState<{ seat: Slot; key: string } | null>(null);
  const [replayFrom, setReplayFrom] = useState({ scene: 0, take: 0 });
  const rewinding = scripted && replayScene < replayFrom.scene;
  const playFrom = useCallback((scene: number) => {
    reset();
    setPaused(false);
    setPressedKey(null);
    setReplayScene(0);
    setReplayFrom((current) => ({ scene, take: current.take + 1 }));
  }, [reset]);
  // Like a video on loop: a few seconds after the plates, the replay starts again.
  useEffect(() => {
    if (!scripted || !replayDone || paused) return;
    const timer = window.setTimeout(() => playFrom(0), 4000);
    return () => window.clearTimeout(timer);
  }, [scripted, replayDone, paused, playFrom]);
  useEffect(() => {
    if (!scripted || replayDone) return;
    let cancelled = false;
    let at = 0;
    const from = replayFrom.scene;
    const fast = () => at < from;
    const mark = (n: number) => { at = n; setReplayScene(n); };
    const act = () => replayActions.current;
    const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
    // Time passes only while the replay isn't paused. Going to a scene, waits are cut short, but
    // each still gives a slide (320 ms) time to land.
    const wait = async (ms: number) => {
      let left = fast() ? Math.min(ms, 360) : ms;
      while (left > 0) {
        if (cancelled) throw new Error("stop");
        const step = Math.min(50, left);
        await sleep(step);
        if (!pausedRef.current) left -= step;
      }
      if (cancelled) throw new Error("stop");
    };
    // How long someone talks: almost nothing while going back to a scene.
    const hold = (ms: number) => wait(fast() ? 30 : ms);
    const until = async (test: () => boolean) => { while (!test()) await wait(150); };
    const caption = (ms: number, show: () => void) => { if (!fast()) void wait(ms).then(show, () => undefined); };
    const speak = async (seat: Slot, ms: number, words?: { kind: "meal" | "news" | "listening"; text: string }) => {
      setGlow((g) => ({ ...g, [seat]: true }));
      setFlow((current) => hear(current, seat));
      // The board's captions for this turn, on the other person's card (lib/replay.ts). No calls.
      const key = NOTES[flowRef.current.index]?.key;
      for (const line of replayCaptions.filter((item) => item.note === key && item.speaker === seat && !item.part)) {
        caption(line.at, () => captionsRef.current.show(seat, line.text, { who: replayNames[seat] }));
      }
      await hold(ms);
      setGlow((g) => ({ ...g, [seat]: false }));
      if (words) (words.kind === "meal" ? setMeals : words.kind === "news" ? setNews : setListens)((heard) => ({ ...heard, [seat]: [...heard[seat], words.text] }));
      await hold(400);
    };
    // Board scene 04: after A's meal, B asks one question back (a small card on A's side) and A answers
    // (on B's side); then the glow goes back to B for her own meal.
    const askBackPart = async (phase: "ask" | "answer", seat: Slot, ms: number) => {
      const line = replayCaptions.find((item) => item.part === phase);
      const next: AskBack = { phase, asker: "B", since: Date.now(), heard: true };
      askBackRef.current = next; setAskBack(next);
      setGlow((g) => ({ ...g, [seat]: true }));
      if (line) caption(400, () => captionsRef.current.show(seat, line.text, { who: replayNames[seat], ...(phase === "ask" ? { kind: "ask" as const } : {}) }));
      await hold(ms);
      setGlow((g) => ({ ...g, [seat]: false }));
      if (phase === "answer") setMeals((heard) => ({ ...heard, A: [...heard.A, replayAskBack.answer] }));
    };
    const bothSlide = async () => { act().commitSlide("A"); await wait(800); act().commitSlide("B"); await wait(900); };
    const pass = async (seat: Slot) => { act().commitSlide(seat); await wait(900); }; // a turn handed on
    // Typing like a person: the finger lands on the key (shown pressed), the letter appears, and the next
    // key comes after an uneven moment, longer before a capital or after a space.
    const typeWord = async (seat: Slot, text: string) => {
      const beats = [420, 330, 510, 380, 450, 300, 560, 400];
      for (const [i, ch] of [...text].entries()) {
        const key = ch === " " ? "space" : ch;
        if (fast()) { act().onKey(seat, ch === " " ? { type: "space" } : { type: "letter", ch }); await hold(30); continue; }
        setPressedKey({ seat, key });
        await wait(140);
        act().onKey(seat, ch === " " ? { type: "space" } : { type: "letter", ch });
        await wait(110);
        setPressedKey(null);
        await wait(beats[i % beats.length] + (ch === " " || /[A-Z']/.test(text[i + 1] ?? "") ? 350 : 0));
      }
    };
    (async () => {
      mark(0); await wait(4800); await bothSlide(); // the instruction note: one turn of the drawn finger first
      // Each question in the film's order (Commercial Cut): Alfonssette (B) first, then Parth (A).
      mark(1); await speak("B", 1800); await pass("B"); await speak("A", 2000); await pass("A"); // Q1, not recorded
      // Q2. Each turn lasts long enough for its caption to be read out. Her fried fish shows in Marathi on
      // Parth's side; his Maggi in English on hers; then she asks him one question back, before he passes.
      mark(2); await speak("B", 6500, { kind: "meal", text: replayTexts.meal_b }); await hold(1500); await pass("B");
      mark(3); await speak("A", 6000, { kind: "meal", text: replayTexts.meal_a });
      mark(4); await askBackPart("ask", "B", 4200); await askBackPart("answer", "A", 4400);
      askBackRef.current = { ...askBackRef.current, phase: "done" }; setAskBack(askBackRef.current); await pass("A");
      mark(5); await hold(4500); // the cue line (the rims wait for Q4)
      await speak("B", 6500, { kind: "news", text: replayNews.B }); await pass("B");
      mark(6); await speak("A", 6500, { kind: "news", text: replayNews.A }); await pass("A"); // Q3
      mark(7); await speak("B", 7000, { kind: "listening", text: replayTexts.listening_b }); await pass("B");
      mark(8); await speak("A", 6000, { kind: "listening", text: replayTexts.listening_a }); await pass("A"); // Q4
      mark(9); await until(() => act().scene === "naming"); await wait(2600); // board 09: the dish paints in, then the keyboards come
      await typeWord("B", "Pe'je "); await wait(700); await typeWord("A", "Maggi"); await wait(1400); await bothSlide(); // Q5: the board's name for the demo dish
      // Explore plays its taps on a loop (FinishExplore's demo) until someone moves on to the plates.
      mark(10); if (fast()) await wait(8000); else await until(() => false);
      await bothSlide(); // keep
      mark(11); await wait(10000); act().clearTable(() => setReplayDone(true)); // the kept plate joins the table
    })().catch(() => undefined);
    return () => { cancelled = true; };
  }, [scripted, replayDone, replayFrom]);

  // ---- Driven by hand (/present) ------------------------------------------------------------------
  // When a person's turn comes on a spoken question, their plate glows and their answer plays: its
  // caption appears on the other person's side, as in the replay. Once it has been heard they slide the
  // note on themselves. After Parth's meal, Alfonssette asks him one question back before he passes.
  useEffect(() => {
    if (!replay || !drive) return;
    const note = NOTES[flow.index];
    const seat = flow.turn;
    if (!note?.spoken || !seat || flowRef.current.heard[seat] || flowRef.current.slid[seat]) return;
    let cancelled = false;
    const wait = (ms: number) => new Promise<void>((resolve, reject) => window.setTimeout(() => cancelled ? reject(new Error("stop")) : resolve(), ms));
    const show = (ms: number, line: () => void) => window.setTimeout(() => { if (!cancelled) line(); }, ms);
    const answers: Record<string, Record<Slot, [number, string | null, "meal" | "news" | "listening" | null]>> = {
      q1: { A: [2000, null, null], B: [1800, null, null] },
      q2: { A: [6000, replayTexts.meal_a, "meal"], B: [6500, replayTexts.meal_b, "meal"] },
      q3: { A: [6500, replayNews.A, "news"], B: [6500, replayNews.B, "news"] },
      q4: { A: [6000, replayTexts.listening_a, "listening"], B: [7000, replayTexts.listening_b, "listening"] },
    };
    const [ms, text, kind] = answers[note.key]?.[seat] ?? [2000, null, null];
    const askBackPart = async (phase: "ask" | "answer", who: Slot, length: number) => {
      const line = replayCaptions.find((item) => item.part === phase);
      const next: AskBack = { phase, asker: "B", since: Date.now(), heard: true };
      askBackRef.current = next; setAskBack(next);
      setGlow((g) => ({ ...g, [who]: true }));
      if (line) show(400, () => captionsRef.current.show(who, line.text, { who: replayNames[who], ...(phase === "ask" ? { kind: "ask" as const } : {}) }));
      await wait(length);
      setGlow((g) => ({ ...g, [who]: false }));
      if (phase === "answer") setMeals((heard) => ({ ...heard, A: [...heard.A, replayAskBack.answer] }));
    };
    (async () => {
      // The first answer to the good-news question waits for the cue line.
      await wait(note.key === "q3" && seat === flowRef.current.first ? 4500 : 700);
      setGlow((g) => ({ ...g, [seat]: true }));
      for (const line of replayCaptions.filter((item) => item.note === note.key && item.speaker === seat && !item.part)) {
        show(line.at, () => captionsRef.current.show(seat, line.text, { who: replayNames[seat] }));
      }
      await wait(ms);
      setGlow((g) => ({ ...g, [seat]: false }));
      if (text && kind) (kind === "meal" ? setMeals : kind === "news" ? setNews : setListens)((heard) => ({ ...heard, [seat]: [...heard[seat], text] }));
      if (note.key === "q2" && seat === "A") {
        await askBackPart("ask", "B", 4200);
        await askBackPart("answer", "A", 4400);
        askBackRef.current = { ...askBackRef.current, phase: "done" }; setAskBack(askBackRef.current);
      }
      // Heard: now this person can slide the note on.
      setFlow((current) => current.index === flowRef.current.index ? hear(current, seat) : current);
    })().catch(() => undefined);
    return () => { cancelled = true; setGlow({ A: false, B: false }); };
  }, [replay, drive, flow.index, flow.turn]);

  // ---- The phone remote (/present and /replay) ------------------------------------------------------
  // Press Q on the screen for a QR code; the phone's Next, Back and Pause arrive here. In the replay
  // they move between scenes. Driven by hand, Next does the next step for whoever's turn it is (once
  // their answer has played), types the demo's name at the naming, and keeps the plate in Explore.
  const remoteCommand = useRef<(cmd: RemoteCommand) => void>(() => undefined);
  useEffect(() => {
    remoteCommand.current = (cmd) => {
      if (scripted) {
        const at = rewinding ? replayFrom.scene : replayScene;
        if (cmd === "pause") { if (!rewinding) setPaused((p) => !p); }
        else playFrom(Math.max(0, Math.min(REPLAY_SCENES.length - 1, at + (cmd === "next" ? 1 : -1))));
        return;
      }
      if (!drive || cmd !== "next") return;
      const current = flowRef.current;
      const note = NOTES[current.index];
      if (!note) return;
      const both = () => { commitSlide("A"); window.setTimeout(() => commitSlide("B"), 700); };
      if (note.key === "q5") {
        if (!dish) return;
        if (nameText(name).length) { both(); return; }
        // The demo's name, typed on both keyboards as the pair would.
        const keys: [Slot, string][] = [..."Pe'je ".split("").map((ch) => ["B", ch] as [Slot, string]), ..."Maggi".split("").map((ch) => ["A", ch] as [Slot, string])];
        keys.forEach(([seat, ch], i) => window.setTimeout(() => onKey(seat, ch === " " ? { type: "space" } : { type: "letter", ch }), 220 * i));
        return;
      }
      if (current.turn) commitSlide(current.turn);
      else both();
    };
  });
  const remote = useRemoteControl(replay, (cmd) => remoteCommand.current(cmd));

  // ---- The table -----------------------------------------------------------------------------
  const typing = !!ask && ask.seats.some((seat) => !ask.done[seat]);
  // A hidden card lies on top of the pile (or by the edge once the plates have merged) until this
  // person slides it away. It uses the keep note's paper; the dashed tape marks it as not a question.
  const cardFor = (seat: Slot): MannersCard | null => manners[seat] ?? (nameBad && naming && !finished ? { kind: "name", text: MANNERS_TEXT.name, seats: SEATS } : null);
  const mannersCard = (seat: Slot) => {
    const card = cardFor(seat);
    if (!card) return null;
    return <div className={`manners-card is-${card.kind}`} role="status">
      <NotePile key={card.kind} slot={seat} angle={seatAngle(seat)} note={{ key: "keep", text: card.text, spoken: false, record: null }} next={null} pile={false}
        slid={false} waiting={false} canSlide={card.kind !== "name"} onSlide={dismissCard} />
    </div>;
  };
  const seatHalf = (seat: Slot) => {
    const slidHere = flow.slid[seat];
    const other: Slot = seat === "A" ? "B" : "A";
    const waiting = slidHere && !flow.slid[other];
    const pileNote = naming ? null : note;
    const asked = !!ask && ask.seats.includes(seat) && !ask.done[seat];
    // Board scene 04: the person who told their meal answers the question asked back.
    const answering = askBack.phase === "answer" && speaking === seat;
    // In the replay's order, she asks after passing her own note: her plate still glows while she asks.
    const askingBack = askBack.phase === "ask" && askBack.asker === seat;
    return <section key={seat} className={`facing-half half-${seat.toLowerCase()}`} aria-label={seat === "A" ? "Top seat (warm)" : "Bottom seat (cool)"}>
      {/* Build board v44 §1.1: the coloured plates are on the table from the start and never change. */}
      {/* On a spoken question the glow shows whose turn it is: only the glowing plate talks. */}
      <SeatStage slot={seat} glowing={flow.turn && !naming ? answering || askingBack || (speaking === seat && !flow.slid[seat]) : glow[seat]}>
        {pileNote && <NotePile slot={seat} angle={seatAngle(seat)} note={pileNote} next={NOTES[index + 1] && !naming ? NOTES[index + 1] : null}
          slid={slidHere} waiting={waiting} canSlide={!scripted && !manners[seat] && canSlide(flow, seat, context)} onSlide={commitSlide} />}
        {pileNote && !manners[seat] && (answering ? <p className="seat-waiting seat-turn is-yours">Your turn<span className="turn-tip">Answer their question.</span></p>
          : askingBack ? <p className="seat-waiting seat-turn is-yours">Your turn</p>
          : waiting ? <p className="seat-waiting">Waiting for the other</p>
          // Before the first question: a glowing plate means it is your turn to talk.
          : pileNote.key === "intro" && !slidHere ? <p className="seat-waiting seat-tip"><GlowMark />Talk when your plate glows. That&apos;s your turn.</p>
          : flow.turn && !slidHere ? <p className={`seat-waiting seat-turn${speaking === seat ? " is-yours" : ""}`}>{speaking === seat ? "Your turn" : "Listening"}
            {pileNote.key === "q1" && <span className="turn-tip">{flow.turn === seat ? "Your plate glows. Talk now." : "Talk when your plate glows."}</span>}</p> : null)}
        {!mergedAt && mannersCard(seat)}
      </SeatStage>
      {/* Live captions of what the other person says, at this person's edge (Q1 to Q4 only). A caption
          from the question before leaves when the next note comes. */}
      {note?.spoken && <CaptionCard lines={captions.lines[seat].filter((line) => line.topic === String(index))} faded={captions.faded} />}
      {/* The symbols from each story are drawn only at the end, around the dish in Explore (Parth, Dec 4). */}
      {/* Storyboard 09: a bubble from the shared plate to this person, with the name both are typing. */}
      {naming && !finished && dish && <div className={`seat-bubble bubble-${seat.toLowerCase()}`} role="status">
        <div className="bubble-text">
          <p className="bubble-link">Now name what you made.</p>
          <NameLine name={name} placeholder="" />
          {/* Board 10: this person pressed Done; the other hasn't yet. */}
          {flow.slid[seat] && !flow.slid[other] && <p className="bubble-wait">Waiting for the other</p>}
        </div>
      </div>}
      {mergedAt && cardFor(seat) && <div className="manners-edge">{mannersCard(seat)}</div>}
      {asked && <div className="memory-ask">
        <p className="memory-prompt">We didn&apos;t catch your meal. Type it in a few words.</p>
        <div className="memory-row">
          <NameLine name={ask.text[seat]} placeholder="Type it here" />
          <button type="button" className="memory-done" disabled={nameText(ask.text[seat]).length < 3} onClick={() => memoryDone(seat)}>Done</button>
        </div>
      </div>}
      {asked && <NameKeyboard slot={seat} name={ask.text[seat]} onKey={onMemoryKey} sentence />}
      {ask && ask.seats.includes(seat) && ask.done[seat] && !composition.data && composition.state !== "pending" && <p className="memory-waiting">Waiting for the other</p>}
      {/* The keep note waits at each person's edge at the finish. Board 10: at the naming the edge holds
          only the keyboard (its Done key does what sliding the naming note did). */}
      {naming && note && !typing && finished && <div className="edge-note">
        <NotePile slot={seat} angle={seatAngle(seat)} note={note} next={null} pile={false} slid={slidHere} waiting={waiting}
          canSlide={!scripted && canSlide(flow, seat, context)} onSlide={commitSlide} />
        {waiting && <p className="seat-waiting">Waiting for the other</p>}
        {/* The same as sliding the note, for people who look for a button. */}
        {/* The naming has its own Done key on the keyboard, so only the keep note gets a button. */}
        {!slidHere && note.key === "keep" && <button type="button" className="edge-button" disabled={scripted || !canSlide(flow, seat, context)} onClick={() => commitSlide(seat)}>Keep it</button>}
        {/* Board 12: if either person declines, nothing is stored and the table goes back to the start. */}
        {!slidHere && note.key === "keep" && <button type="button" className="edge-decline" disabled={scripted} onClick={() => clearTable()}>Not this time</button>}
      </div>}
      {/* What became of the plate, once for each person, at their own edge and facing them. The two
          copies say the same thing, so a screen reader hears it once. */}
      {finished && keep.state === "saved" && !keep.keepsake && <p className="seat-finished-note" role={seat === "B" ? "status" : undefined} aria-hidden={seat === "A" || undefined}>
        {replay ? "Both chose to keep it." : screenOnly ? "Left on this table. The online copy keeps only a picture of the dish and its name, for up to seven days. Save it from the QR code now." : "Kept on the table."}</p>}
      {finished && keep.state === "error" && <p className="seat-finished-note is-retry" role={seat === "B" ? "alert" : undefined}>{keep.error} <button type="button" onClick={() => setKeep({ state: "none" })}>Try again</button>{" "}
        <button type="button" className="is-leave" onClick={() => clearTable()}>Leave it</button></p>}
      {naming && !finished && dish && scene === "naming" && <NameKeyboard slot={seat} name={name} onKey={scripted ? ignoreKey : onKey} pressed={scripted && pressedKey?.seat === seat ? pressedKey.key : null}
        onDone={scripted ? ignoreKey : () => commitSlide(seat)} canDone={!flow.slid[seat] && canSlide(flow, seat, context)} />}
    </section>;
  };

  // ---- Earlier pairs' plates ---------------------------------------------------------------------
  const keptId = keep.state === "saved" ? keep.plateId : undefined;
  // While this pair's plate is on the centre it isn't among the others yet; it joins as the table clears.
  const ringPlates = earlier.filter((plate) => clearing || !finished || plate.id !== keptId).slice(0, MAX_EARLIER);

  // ---- The finish (build board scenes 11 and 12) ------------------------------------------------
  // Explore while the keep note waits; once both keep, the plates from the other pairs. In the replay
  // the conversation's symbols are the table's painted ones; at a live table, what Claude drew.
  // With the seat swap, Parth's painted symbols are Seat A's and Alfonssette's (`fonsi`) Seat B's, each
  // with the line it stands for in both languages (lib/explore-texts.ts).
  const REPLAY_SYMBOLS: ExploreSymbol[] = REPLAY_EXPLORE_SYMBOLS.map(({ art, seat, word, line }) => ({ seat, word: word.en, art, words: word, line }));
  const typedMealOf = (seat: Slot) => ask?.done[seat] ? nameText(ask.text[seat]) : "";
  const exploreTexts = {
    meal: { A: typedMealOf("A") || heardText(meals, "A"), B: typedMealOf("B") || heardText(meals, "B") },
    news: { A: heardText(news, "A"), B: heardText(news, "B") },
    kept: { A: heardText(listens, "A"), B: heardText(listens, "B") },
  };
  const storedWorkFor = (plate: SavedPlate) => storedWork((momaSnapshot as MomaSnapshot).works,
    plate.components.flatMap((item) => item.label.toLowerCase().split(/[^a-z]+/)).filter((word) => word.length > 2), []);
  const finishedCard = <div className="finished-card">
    <FinishExplore phase={keep.state === "saved" ? "plates" : "explore"} layout={side ? "side" : portrait ? "tall" : "stacked"}
      dish={dish ?? null} name={nameText(name)} ingredients={words?.ingredients ?? dish?.components.map((item) => item.label).join(" · ") ?? ""}
      demo={scripted ? { paused } : undefined}
      symbols={replay ? REPLAY_SYMBOLS : symbols.map(({ seat, word, d }) => ({ seat, word, d }))} texts={exploreTexts}
      works={moma ? [moma, ...momaMore] : []} plates={ringPlates} lastKept={lastKept} rimHue={rimHue} storedWorkFor={storedWorkFor} keptId={keptId} onFocusChange={setFocusing}
      langs={replay ? EXPLORE_REPLAY_LANGS : { A: seats.A.lang, B: seats.B.lang }} translate={replay ? null : translateLive} drafts={replay ? REPLAY_DRAFTS : undefined}
      // What happens next, so the end isn't a mystery: the plate joins the table and it is set again.
      countdown={keep.state === "saved" && !clearing ? <ClearCountdown key={keep.plateId} seconds={scripted ? 10 : 20} paused={scripted && paused} /> : null}
      // Scene 12: the shared plate takes its place in the row; the phone link shows once both kept it.
      shelf={{ painted: replay, replay, who: replay ? "Alfonssette & Parth" : "A pair at this table", keepsake: keep.state === "saved" ? keep.keepsake : null, sharedPlate: sharedSvg }} />
    <Link className="finished-credits" href="/credits">All credits &amp; public-domain references ›</Link>
  </div>;

  // A div: the site layout's <main> already holds the page.
  return <div ref={mainRef} className={`facing-table${portrait ? " is-tall" : ""}${side ? " is-side" : ""}${naming ? " is-naming" : ""}${naming && dish && !finished ? ` is-scene-${scene}` : ""}${finished ? " is-finished" : ""}${focusing ? " is-focusing" : ""}${mergedAt ? " is-merged" : ""}${typing ? " is-asking" : ""}${clearing ? keptId ? " is-clearing is-keeping" : " is-clearing" : ""}${replay && paused ? " is-paused" : ""}`}
    style={{ "--name-line": `url("${tableArt("ot_shared_name-line")}")` } as React.CSSProperties}>
    {/* The page's heading, for screen readers: the table itself has no visible title. */}
    <h1 className="sr-only">{replay ? "Said Over Dinner: a replay of a test encounter" : "Said Over Dinner: the table"}</h1>
    {SEATS.map(seatHalf)}
    {/* Storyboard 06: the cue line, once for each person. */}
    {/* The coloured-pencil filters every symbol on the table uses. */}
    <SymbolPencil />
    {cue && <div className="cue-line" role="status"><p className="cue-a">{cue}</p><p className="cue-b">{cue}</p></div>}

    {naming && <div className="shared-centre">
      <div className={`shared-plate${dish ? " has-dish" : ""}`} ref={sharedSvg}>
        <SharedPlateArt food={dish?.shapes} animate painted={replay && !!dish} label={dish ? `One dish from both memories: ${dish.components.map((item) => item.label).join(", ")}` : undefined} />
        {composition.state === "pending" && <p className="shared-status">Painting your plate…</p>}
        {composition.state === "error" && <div className="shared-status is-error" role="alert">
          <p>{composition.error}</p>
          <div className="shared-retry">
            {!composition.final && <button type="button" onClick={() => setComposeRequested((n) => n + 1)}>Try again</button>}
            <button type="button" onClick={reset}>Start again</button>
          </div>
        </div>}
      </div>
    </div>}

    {finished && finishedCard}

    {/* Scene 00: one consent card per person, facing them; the table starts once both have chosen. */}
    {resting && <TableResting />}
    {!replay && !resting && (!bothChose(seats) || mic === "ask" || mic === "opening") && <SeatConsent seats={seats} opening={mic === "opening"} hears={hears} onLang={chooseLang} onChoose={chooseMic} />}
    {/* Then, if either allowed the microphone, staff's check as before. */}
    {mic === "check" && <div className="mic-overlay" role="dialog" aria-modal="true" aria-label="Microphone check">
      <FacingMicCheck capture={capture} snapshot={snapshot} glowAt={GLOW_DB}
        onStart={() => setMic("on")} onSkip={() => { void capture.stopAll(); setMic("off"); }} />
    </div>}
    {micError && <p className="mic-error" role="status">{micError}</p>}
    {/* For staff: why no symbols are coming. Transcription first, since symbols depend on it. */}
    {!replay && !micError && (() => {
      const line = mic === "on" && snapshot.failure ? `Transcription stopped: ${snapshot.failure.message}`
        : mic === "on" && noWords ? "Voices, but no words transcribed on this question. This browser's speech recognition may not be working; try Google Chrome. A meal it didn't hear is asked for in writing before the plate."
          : symbolTrouble || captions.trouble;
      return line ? <p className="mic-error speech-trouble" role="status">{line}</p> : null;
    })()}
    {/* Hidden at the finish: the Explore columns and the plates use that edge. */}
    {hosted && !replay && !finished && (screenOnly || examplesShown) && <p className="facing-replay-label">{screenOnly ?
      "The earlier plates are examples. This online table saves nothing, except a dish both people keep: its picture and name, for up to seven days, for the QR code." :
      "Some earlier plates are examples, until more pairs here keep theirs. A plate is saved only when both people keep it."}</p>}
    {/* A phone held sideways is too short for two places at the table: upright, it works (facing-table.css, "On a phone"). */}
    {!replay && !smallOk && <div className="small-screen" role="dialog" aria-label="Screen size">
      <h2>Hold your phone upright</h2>
      <p>Lay it flat between the two of you, one at each end, facing each other.</p>
      <div className="small-screen-actions">
        <Link href="/replay">Watch the sample</Link>
        <button type="button" onClick={() => setSmallOk(true)}>Open the table anyway</button>
        <Link className="small-screen-about" href="/about">About the art</Link>
      </div>
    </div>}
    {scripted && rewinding && <div className="replay-rewind" role="status">Going to {REPLAY_SCENES[replayFrom.scene]}…</div>}
    {replay && <RemotePairing room={remote.room} shown={remote.shown} phone={remote.phone} />}
    {scripted && filming && <ReplayPlayer scenes={REPLAY_SCENES} current={rewinding ? replayFrom.scene : replayScene} paused={paused} done={replayDone}
      skipping={rewinding} onToggle={() => { if (!rewinding) setPaused((p) => !p); }} onScene={playFrom} />}
    {scripted && <p className="facing-replay-label">Replay of a test encounter
      {/* Small screens only (facing-table.css): a phone often opens the replay from a shared link, so it gets a way home. */}
      <span className="replay-home"> · <Link href="/">Home</Link></span></p>}
  </div>;
}

// A small plate with its glow, in the seat's colour, beside the line that explains the glow.
function GlowMark() {
  return <svg className="glow-mark" viewBox="0 0 24 24" aria-hidden="true">
    <circle className="glow-mark-ring" cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" strokeWidth="3.5" opacity="0.55" />
    <circle cx="12" cy="12" r="6.8" fill="#fffdf7" stroke="#3b3027" strokeWidth="1.3" />
    <circle cx="12" cy="12" r="3.8" fill="none" stroke="#3b3027" strokeWidth="0.8" opacity="0.5" />
  </svg>;
}

// The finish says what happens next: in a few seconds the plate joins the earlier ones and the table is
// set for the next pair. Mounted when the plate is kept, alongside the timer that clears the table.
// The replay's controls, like a video player's: play or pause, the previous and next scene, and every
// scene by name. Space plays or pauses; the arrow keys move a scene back or on. The bar fades while
// the mouse is still, so it stays out of a shot.
// While it is going to a scene (behind the cover) there is nothing to pause: a pause then would freeze
// the scene before it had faded in, on an empty table.
function ReplayPlayer({ scenes, current, paused, done, skipping, onToggle, onScene }: {
  scenes: string[]; current: number; paused: boolean; done: boolean; skipping: boolean; onToggle: () => void; onScene: (scene: number) => void;
}) {
  const [shown, setShown] = useState(true);
  const live = useRef({ current, onToggle, onScene });
  useEffect(() => { live.current = { current, onToggle, onScene }; });
  useEffect(() => {
    let timer = 0;
    const wake = () => { setShown(true); window.clearTimeout(timer); timer = window.setTimeout(() => setShown(false), 2500); };
    const onKey = (event: KeyboardEvent) => {
      const { current: at, onToggle: toggle, onScene: go } = live.current;
      if (event.key === " ") { event.preventDefault(); toggle(); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); go(Math.max(0, at - 1)); }
      else if (event.key === "ArrowRight" || event.key === "PageDown") { event.preventDefault(); go(Math.min(scenes.length - 1, at + 1)); }
      else if (event.key === "r" || event.key === "R") go(at);
      else return;
      wake();
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(timer); window.removeEventListener("pointermove", wake); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", onKey); };
  }, [scenes.length]);
  // On the page itself, not inside the table, which is turned sideways on a wide screen.
  const host = useSyncExternalStore(noSubscribe, () => document.body, () => null);
  if (!host) return null;
  return createPortal(<nav className={`replay-player${shown || paused ? " is-shown" : ""}`} aria-label="Replay controls">
    <button type="button" onClick={() => onScene(Math.max(0, current - 1))} aria-label="Previous scene">‹</button>
    <button type="button" className="replay-play" onClick={onToggle} disabled={skipping} aria-label={paused ? "Play" : "Pause"}>{paused ? "Play" : "Pause"}</button>
    <button type="button" onClick={() => onScene(Math.min(scenes.length - 1, current + 1))} aria-label="Next scene">›</button>
    <ol className="replay-scenes">
      {scenes.map((name, i) => <li key={name}><button type="button" className={i === current && !done ? "is-current" : i < current || done ? "is-past" : undefined}
        aria-current={i === current ? "step" : undefined} onClick={() => onScene(i)}>{name}</button></li>)}
    </ol>
  </nav>, host);
}

function ClearCountdown({ seconds, paused = false }: { seconds: number; paused?: boolean }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setLeft((n) => Math.max(0, n - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [paused]);
  return <p className="finished-next" role="timer" aria-live="off">Your plate joins the table for the next pair in {left}…</p>;
}
