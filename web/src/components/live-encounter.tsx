"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LivePlate, Motif } from "./live-plate";
import { MomaShelf } from "./moma-shelf";
import { Candle, CutleryArt, PlateArt, TableSettings, type SeatProgress } from "./table-settings";
import { pickRims } from "../lib/rims";
import { ClothTraces } from "./cloth-traces";
import { EarlierFeed } from "./earlier-feed";
import { FoodIllustration } from "./sample-encounter";
import { earlierPlate } from "../lib/sample-data";
import type { Composition, LiveStatus, SavedPlate, Slot, StoryLayer } from "../lib/live-types";
import type { Keepsake } from "../lib/table-backend";
import { CaptureStatus, MicSetup, SpeechTurn, useSpeechCapture } from "./speech-capture";
import { captureCommand, turnText } from "../lib/speech/capture";
import { hasBrowserRecognition } from "../lib/speech/browser-recognition";
import { liveBackend } from "../lib/table-backend";
import { createReplayBackend, replayLabel } from "../lib/replay";
import { useReplayDriver } from "./replay-driver";
import { useSeatReady } from "../lib/seat-ready";
import "./corner-table.css";

const noSubscribe = () => () => {};

type Turn = "meal_a" | "meal_b" | "listening_a" | "listening_b";
type Stage = "warmup" | "notice" | Turn | "goodnews" | "waiting" | "reveal" | "naming" | "complete" | "finished" | "incomplete" | "ended";
type View = "plate" | "moma" | "earlier";
type Job<T> = { state: "idle" | "pending" | "ready" | "error"; data?: T; error?: string };
type Share = "undecided" | "saving" | "saved" | "error" | "private";

const turnOrder: Turn[] = ["meal_a", "meal_b", "listening_a", "listening_b"];
const turnInfo: Record<Turn, { slot: Slot; kind: "meal" | "listening" }> = {
  meal_a: { slot: "A", kind: "meal" }, meal_b: { slot: "B", kind: "meal" },
  listening_a: { slot: "A", kind: "listening" }, listening_b: { slot: "B", kind: "listening" },
};
const seat = (slot: Slot) => slot === "A" ? "Left seat" : "Right seat";
const other = (slot: Slot): Slot => slot === "A" ? "B" : "A";
const emptyTexts: Record<Turn, string> = { meal_a: "", meal_b: "", listening_a: "", listening_b: "" };
// Shown when the status request never answers: the server is down, or Chrome opened the table at the Wi-Fi address.
const serverDown = "The local server isn't answering. Open http://127.0.0.1:3100/table-mode on this computer.";
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Table mode is always corner seating: the screen lies flat at a table corner, one seat along the
// left edge facing east, the other along the bottom edge facing north. Phones stack the seats.
const narrowQuery = "(max-width: 760px)";
const subscribeNarrow = (listener: () => void) => {
  const query = window.matchMedia(narrowQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
};

// Demo replay: leaving it reloads the live table, so no replay state carries over. The /replay page
// (the public copy) has no live table behind it, so leaving goes to the home page instead.
function leaveReplay() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("replay")) { window.location.assign(new URL(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`, url.origin)); return; }
  url.searchParams.delete("replay");
  window.location.assign(url);
}

// replay: the offline demo replay (/table-mode?replay=1). It swaps the server for authored fixtures
// (lib/replay.ts) and plays the encounter itself (replay-driver.ts); nothing is sent or saved.
// idleSeconds: the quiet return once an encounter is over. abandonSeconds: the longer return for every other
// stage, so a pair who walk away mid-encounter don't leave their words for the next strangers.
export default function LiveEncounter({ tableMode = false, idleSeconds = 180, abandonSeconds = 480, replay = false }: { tableMode?: boolean; idleSeconds?: number; abandonSeconds?: number; replay?: boolean }) {
  const [backend] = useState(() => replay ? createReplayBackend() : liveBackend);
  const [replayFinished, setReplayFinished] = useState(false);
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [statusTried, setStatusTried] = useState(false);
  const [stage, setStage] = useState<Stage>("warmup");
  const [texts, setTexts] = useState(emptyTexts);
  const [missing, setMissing] = useState<Turn | null>(null);
  // Which museum plates' rims the two seats get. The first encounter after loading (and the replay) uses
  // the first two; each new encounter at a live table draws a fresh pair.
  const [rims, setRims] = useState<[number, number]>([0, 1]);
  const [composition, setComposition] = useState<Job<Composition>>({ state: "idle" });
  const [story, setStory] = useState<Job<StoryLayer>>({ state: "idle" });
  const [view, setView] = useState<View>("plate");
  const [selected, setSelected] = useState<string | null>(null);
  const [earlierNote, setEarlierNote] = useState<"closed" | "overview" | "origins">("closed");
  const [layerVisible, setLayerVisible] = useState(true);
  const [named, setNamed] = useState(false);
  const [endPending, setEndPending] = useState(false);
  const [share, setShare] = useState<Share>("undecided");
  const [shareError, setShareError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [earlierList, setEarlierList] = useState<Job<SavedPlate[]>>({ state: "idle" });
  const [earlierIndex, setEarlierIndex] = useState(0);
  const [idleLeft, setIdleLeft] = useState<number | null>(null);
  const [tapSeat, setTapSeat] = useState<Slot>("A");
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(narrowQuery).matches, () => false);
  const browserSpeech = useSyncExternalStore(noSubscribe, hasBrowserRecognition, () => false);
  // Live speech: on when DEEPGRAM_API_KEY is set, until this encounter switches to typing.
  const { capture, snapshot: speechSnap } = useSpeechCapture();
  const [typedOnly, setTypedOnly] = useState(false);
  const [keep, setKeep] = useState<{ state: "idle" | "pending" | "ready" | "none" | "error"; data?: Keepsake; error?: string }>({ state: "idle" });
  const [fallback, setFallback] = useState("");
  const [finishing, setFinishing] = useState(false);
  const [speechNote, setSpeechNote] = useState("");
  // Pass ends the encounter for both, so it asks first, in the band of the person passing.
  const [passPending, setPassPending] = useState<Turn | null>(null);
  const run = useRef(0);
  // D33: every shared step (Continue, Begin, We've both shared, See our plate, Name our plate, We've
  // named it, saving, Start again, Clear the table) runs only after a tap from each seat.
  const seatsReady = useSeatReady();
  const requestIds = useRef({ compose: newId("compose"), story: newId("story"), contribution: newId("contribution") });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const noteHeadingRef = useRef<HTMLHeadingElement>(null);
  const noteOpenerRef = useRef<HTMLButtonElement | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  // The pair's own dish, drawn off-screen for the keepsake: only their shapes, no seat rim or ornaments.
  const keepsakeRef = useRef<HTMLDivElement>(null);

  const refreshStatus = useCallback(() => {
    backend.status().then((data) => { if (data) setStatus(data); }).catch(() => undefined).finally(() => setStatusTried(true));
  }, [backend]);
  useEffect(refreshStatus, [refreshStatus]);
  useEffect(() => { if (selected || earlierNote !== "closed") noteHeadingRef.current?.focus({ preventScroll: true }); }, [selected, earlierNote]);

  // The listening layer needs both responses and the plate's components. The food image never waits on it.
  const textsRef = useRef(emptyTexts);
  const plateRef = useRef<Composition | null>(null);
  const listeningDoneRef = useRef(false);
  const storyStartedRef = useRef(false);

  const maybeStartStory = useCallback(() => {
    const plate = plateRef.current;
    if (!plate || !listeningDoneRef.current || storyStartedRef.current) return;
    storyStartedRef.current = true;
    const token = run.current;
    const t = textsRef.current;
    setStory({ state: "pending" });
    backend.story({
      requestId: requestIds.current.story, mealA: t.meal_a.trim(), mealB: t.meal_b.trim(),
      listeningA: t.listening_a.trim(), listeningB: t.listening_b.trim(),
      components: plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
    }).then((data) => { if (token === run.current) setStory({ state: "ready", data }); })
      .catch((error: Error) => { if (token === run.current) setStory({ state: "error", error: error.message }); })
      .finally(refreshStatus);
  }, [refreshStatus, backend]);

  const startCompose = useCallback((mealA: string, mealB: string) => {
    const token = run.current;
    setComposition({ state: "pending" });
    backend.compose({ requestId: requestIds.current.compose, mealA, mealB })
      .then((data) => {
        if (token !== run.current) return;
        setComposition({ state: "ready", data });
        if (data.status === "ok") { plateRef.current = data; maybeStartStory(); }
      })
      .catch((error: Error) => { if (token === run.current) setComposition({ state: "error", error: error.message }); })
      .finally(refreshStatus);
  }, [refreshStatus, maybeStartStory, backend]);

  const plate = composition.state === "ready" && composition.data?.status === "ok" ? composition.data : null;

  const clearJobs = () => {
    run.current += 1;
    requestIds.current = { compose: newId("compose"), story: newId("story"), contribution: newId("contribution") };
    plateRef.current = null; listeningDoneRef.current = false; storyStartedRef.current = false;
    setComposition({ state: "idle" }); setStory({ state: "idle" });
  };

  const reset = () => {
    clearJobs(); textsRef.current = emptyTexts;
    setStage("warmup"); setTexts(emptyTexts); setMissing(null); if (!replay) setRims(pickRims());
    setView("plate"); setSelected(null); setEarlierNote("closed");
    setLayerVisible(true); setNamed(false); setEndPending(false);
    setShare("undecided"); setShareError(""); setSavedId(null); setKeep({ state: "idle" });
    setEarlierList({ state: "idle" }); setEarlierIndex(0); setIdleLeft(null); setTapSeat("A");
    setTypedOnly(false); setFallback(""); setFinishing(false); setSpeechNote(""); seatsReady.clear(); setPassPending(null); void capture.reset();
  };
  const resetRef = useRef(reset);
  useEffect(() => { resetRef.current = reset; });

  const done = (turn: Turn, spoken?: string) => {
    const next = spoken === undefined ? texts : { ...texts, [turn]: spoken };
    if (endPending || stage !== turn || next[turn].trim().length < 3) return;
    const index = turnOrder.indexOf(turn);
    textsRef.current = next;
    if (spoken !== undefined) setTexts(next);
    if (turn === "meal_b") startCompose(next.meal_a.trim(), next.meal_b.trim());
    // After both meal memories comes the unrecorded good-news exchange; the plate is drawn meanwhile.
    setStage(turn === "meal_b" ? "goodnews" : index < 3 ? turnOrder[index + 1] : "waiting");
    if (turn === "listening_b") { listeningDoneRef.current = true; maybeStartStory(); }
  };

  // speechDone awaits the speech drain, so it calls the latest done(): by then Pass, End or its
  // confirmation may have changed the stage, and done() must see that, not the stage at the tap.
  const doneRef = useRef(done);
  useEffect(() => { doneRef.current = done; });

  // Revising sends only the flagged part again, as a new, deliberate request. A flagged plate goes
  // back to the meal memories; a flagged listening layer keeps the plate and asks the listening turns again.
  const reviseMeals = () => { clearJobs(); setStage("meal_a"); };
  const reviseListening = () => {
    run.current += 1;
    requestIds.current.story = newId("story");
    listeningDoneRef.current = false; storyStartedRef.current = false;
    setStory({ state: "idle" }); setStage("listening_a");
  };
  const retryCompose = () => startCompose(texts.meal_a.trim(), texts.meal_b.trim());
  const retryStory = () => { requestIds.current.story = newId("story"); storyStartedRef.current = false; maybeStartStory(); };

  const turn = turnOrder.includes(stage as Turn) ? stage as Turn : null;
  const info = turn ? turnInfo[turn] : null;
  const layer = story.state === "ready" && story.data?.status === "ok" ? story.data : null;
  const ready = !!plate && !!layer;
  const result = ["reveal", "naming", "complete", "finished"].includes(stage) && plate && layer;
  const component = plate?.components.find((item) => item.id === selected) ?? null;
  const live = status?.claude ?? false;

  // Deepgram when its key is set; otherwise the browser's own recognizer, where the browser has one.
  const engine = status?.speech?.configured ? "deepgram" : status?.speech?.browser && browserSpeech ? "browser" : null;
  const speechOn = !!engine && !typedOnly;
  const hosted = !!status?.hosted;
  const activeSlot = info?.slot ?? null;
  // Each stage change moves focus to its h1, so a screen reader hears the new question. A typed turn
  // instead focuses that seat's field (the h1's announcement still reads out through role="status").
  const typedTurn = !!turn && !speechOn && view === "plate";
  useEffect(() => {
    if (typedTurn && fieldRef.current) fieldRef.current.focus({ preventScroll: true });
    else headingRef.current?.focus({ preventScroll: true });
  }, [stage, view, narrow, typedTurn]);
  // Capture runs only during the four recorded turns (and the operator's level check on the notice
  // screen). Every other stage, including the warm-up, stops the stream and every track.
  useEffect(() => {
    if (engine) capture.setEngine(engine);
    const command = captureCommand(stage, speechOn);
    if (command === "start" && turn && activeSlot) void capture.startTurn(turn, activeSlot);
    else if (command === "stop") void capture.stopAll();
  }, [speechOn, engine, turn, activeSlot, stage, capture]);
  // A microphone, Deepgram or allowance failure switches this encounter to typing, keeping what was heard.
  useEffect(() => capture.subscribe(() => {
    const snap = capture.getSnapshot();
    if (!snap.failure) return;
    setTypedOnly(true);
    setFallback(`${snap.failure.kind === "microphone" ? "Microphone unavailable" : snap.failure.kind === "budget" ? "Speech allowance used up" : "Speech-to-text stopped"}: ${snap.failure.message} Please type instead for the rest of this encounter.`);
    const heard = turnText(snap), key = snap.turn;
    if (key && heard) setTexts((current) => current[key] ? current : { ...current, [key]: heard });
  }), [capture]);

  // Done while recording: drain the final words, and after listening B confirm capture has stopped.
  const speechDone = async (key: Turn) => {
    if (finishing) return;
    const token = run.current;
    setFinishing(true); setSpeechNote("");
    const words = await capture.finishTurn();
    const enough = words.trim().length >= 3;
    if (key === "listening_b" && enough) await capture.stopAll();
    if (token !== run.current) return;
    setFinishing(false);
    if (!enough) { setSpeechNote("Nothing was heard for this turn yet. Resume recording, or type instead."); return; }
    doneRef.current(key, words);
  };
  const typeInstead = async () => {
    const token = run.current;
    const key = turn;
    setTypedOnly(true); setSpeechNote("");
    setFallback("Typing for the rest of this encounter. The microphone is off.");
    const words = key ? await capture.finishTurn() : "";
    if (token !== run.current) return;
    await capture.stopAll();
    if (token !== run.current) return;
    if (key && words) setTexts((current) => current[key] ? current : { ...current, [key]: words });
  };

  // Only the public fields leave the page; the server rebuilds the record from an allowlist.
  const savePlate = () => {
    if (!plate || !layer || share === "saving" || share === "saved") return;
    const token = run.current;
    setShare("saving"); setShareError("");
    backend.savePlate({
      contributionId: requestIds.current.contribution, agreement: "both_seats",
      plate: {
        components: plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
        shapes: plate.shapes, origins: plate.origins, combination_explanation: plate.combination_explanation,
        traces: layer.traces.map((trace) => trace.wording === "quotation" ? { ...trace, text: "" } : trace), motifs: layer.motifs,
      },
    }).then(({ plate: saved }) => {
      if (token !== run.current) return;
      setSavedId(saved.id); setShare("saved");
      keepDish(saved.id);
    })
      .catch((error: Error) => { if (token === run.current) { setShareError(error.message); setShare("error"); } });
  };
  // The keepsake image is drawn from this pair's own shapes (keepsakeRef), never from a query that
  // could match an earlier pair's dish in the feed.
  const keepDish = (plateId: string) => {
    const token = run.current;
    setKeep({ state: "pending" });
    const art = keepsakeRef.current?.querySelector("svg");
    (art ? dishPng(art) : Promise.reject(new Error("The dish isn't ready to copy.")))
      .then((png) => backend.keep({ plateId, png }))
      .then((data) => { if (token === run.current) setKeep(data ? { state: "ready", data } : { state: "none" }); })
      .catch((error: Error) => { if (token === run.current) setKeep({ state: "error", error: error.message }); });
  };

  const loadEarlier = () => {
    const token = run.current;
    setEarlierList({ state: "pending" }); setEarlierIndex(0);
    backend.listPlates().then((plates) => { if (token === run.current) setEarlierList({ state: "ready", data: plates }); })
      .catch((error: Error) => { if (token === run.current) setEarlierList({ state: "error", error: error.message }); });
  };

  // Table mode: once an encounter is over (or hasn't started), a few quiet minutes return the table to the warm-up.
  // Every other stage (turns, waiting, the reveal, naming, the save question) returns after a longer quiet spell.
  // A timeout only clears the table; it never saves.
  const idleEligible = ["notice", "finished", "ended", "incomplete"].includes(stage) ||
    (stage === "complete" && (share === "saved" || share === "private"));
  const idleLimit = !tableMode || replay || stage === "warmup" ? null : idleEligible ? idleSeconds : Math.max(abandonSeconds, idleSeconds);
  useEffect(() => {
    if (idleLimit === null) return;
    let last = Date.now();
    const touch = () => { last = Date.now(); setIdleLeft((left) => left === null ? left : null); };
    const events = ["pointerdown", "keydown", "input", "wheel", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(() => {
      const left = Math.ceil(idleLimit - (Date.now() - last) / 1000);
      if (left <= 0) resetRef.current();
      else setIdleLeft(left <= 30 ? left : null);
    }, 1000);
    return () => { window.clearInterval(timer); setIdleLeft(null); events.forEach((name) => window.removeEventListener(name, touch)); };
  }, [idleLimit]);

  useEffect(() => {
    if (!replay) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") leaveReplay(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [replay]);
  const replayStep = stage === "waiting" ? `waiting:${plate && layer ? "ready" : "pending"}` : stage === "complete" ? `complete:${share}` : stage;
  useReplayDriver(replay, replayStep, {
    type: (key, text) => setTexts((current) => ({ ...current, [key]: text })),
    done: (key, text) => done(key, text),
    openDetail: (id) => { setTapSeat("A"); setSelected(id); },
    tap: (slot) => pressShared(slot),
  }, () => setReplayFinished(true));

  const others = (earlierList.data ?? []).filter((item) => item.id !== savedId);
  const earlierPick = earlierList.state === "ready" && others.length ? others[Math.min(earlierIndex, others.length - 1)] : null;
  const showFictional = earlierList.state === "ready" && !others.length;

  const corner = tableMode && !narrow;
  const seats = corner || narrow;
  // The touchscreen lies flat as the tabletop. In side-by-side table mode each seat's plate, fork and spoon
  // stay painted at that seat from the warm-up to the end; everything else appears above them.
  const edge = tableMode && !seats;

  const fullTitle = (where: View) => where === "moma" ? "From MoMA's collection" : where === "earlier" ? "Explore earlier plates" :
    info ? info.kind === "meal" ? "What's a meal that reminds you of someone?" : "What's one detail from your partner's story that stayed with you, and why?" :
    ({ warmup: "What did you eat today, and where were you when you ate it?", goodnews: "What's something good that happened to you recently, big or small?", notice: "Two memories, then a moment to listen", waiting: composition.state === "error" ? "The plate didn't come through" : ready ? "Your plate is ready" : "Your plate is being made",
      reveal: "Your shared plate", naming: "What would you name it?",
      complete: share === "saved" ? "Your plate is on the table now" : "Your plate is named", finished: share === "saved" ? "Your plate is on the table now" : "Your plate is named",
      incomplete: "This plate needs both voices", ended: "Encounter ended" } as Record<string, string>)[stage];
  const announceFor = (where: View) =>
    info ? `${info.kind === "meal" ? "Meal memory" : `Listening response to the ${seat(other(info.slot)).toLowerCase()}`} · ${seat(info.slot)}'s turn · ${speechOn ? "spoken" : "typed"}` :
    where === "moma" ? "Works from MoMA's collection whose titles share a food with your plate." :
    where === "earlier" ? showFictional ? "Fictional earlier-pair example. No actual visitor records." :
      earlierList.state === "ready" ? "Earlier pairs at this table, newest first. Each pair chose to leave their plate here." : "" :
    stage === "warmup" ? `${corner ? "Sit at the corner, one of you on each side." : "Sit side by side."} Each answer briefly. This warm-up isn't typed or sent anywhere.` :
    result ? "It began with both your stories." : "";
  // One h1 per screen, and it takes focus on each stage change. Corner mode repeats the shared wording as an h2 on the other side.
  // Corner seating puts each question inside the plate, so it uses the shortest wording that still asks it.
  const cornerTitles: Record<string, string> = {
    warmup: "What did you eat today, and where?", notice: "Ready when you are", goodnews: "Something good that happened lately?",
    meal: "A meal that reminds you of someone", listening: "What stayed with you, and why?",
  };
  const titleFor = (where: View) => corner && where === "plate" ? (info ? cornerTitles[info.kind] : cornerTitles[stage]) ?? fullTitle(where) : fullTitle(where);
  const heading = (where: View, main: boolean) => <header className="encounter-heading">
    {main ? <h1 ref={headingRef} tabIndex={-1}>{titleFor(where)}</h1> : <h2 className="panel-title">{titleFor(where)}</h2>}
    <p className="stage-announcement" role={main ? "status" : undefined}>{announceFor(where)}</p>
  </header>;

  // Turns completed so far, for the stitched settings. Colour arrives one turn at a time.
  const flow: Stage[] = ["warmup", "notice", "meal_a", "meal_b", "goodnews", "listening_a", "listening_b", "waiting"];
  const position = flow.indexOf(stage);
  const settingsShown = position >= 0 && view === "plate";
  // After the turns (reveal onward), a turn stays coloured if it was answered, so the settings never fade.
  const turnDone = (item: Turn) => position >= 0 ? position > flow.indexOf(item) : !!result || texts[item].trim().length >= 3;
  const progress: SeatProgress = {
    A: { meal: turnDone("meal_a"), listening: turnDone("listening_a"), rim: rims[0] },
    B: { meal: turnDone("meal_b"), listening: turnDone("listening_b"), rim: rims[1] },
  };
  const lit = turnDone("listening_b");

  const closeNote = () => {
    setSelected(null); setEarlierNote((note) => note === "closed" ? note : "closed");
    requestAnimationFrame(() => {
      if (noteOpenerRef.current?.isConnected) noteOpenerRef.current.focus({ preventScroll: true });
      else headingRef.current?.focus({ preventScroll: true });
    });
  };
  const backToPlate = () => { setView("plate"); setEarlierNote("closed"); };

  // The shared step on screen now, if any. Each seat's plate shows its own button; after a tap that
  // plate waits, the other is unchanged, and the step runs once both have tapped.
  const sharedStep: { key: string; label: string; waiting?: string; disabled?: boolean; secondary?: boolean } | null =
    stage === "warmup" ? { key: "warmup", label: "Continue" } :
    stage === "notice" ? { key: "notice", label: "Begin", disabled: !live } :
    stage === "goodnews" ? { key: "goodnews", label: "We've both shared" } :
    stage === "waiting" && ready ? { key: "waiting", label: "See our plate" } :
    stage === "reveal" ? { key: "reveal", label: "Name our plate" } :
    stage === "naming" ? { key: "naming", label: "We've named it" } :
    stage === "complete" && named && share === "undecided" ? { key: "save", label: "We both agree", waiting: "You agreed · waiting for them" } :
    // D34: once the save choice is made, Clear the table sits in the plate straight away (no Finish step).
    stage === "complete" && named && (share === "saved" || share === "private") ? { key: "clear", label: "Clear the table" } :
    stage === "finished" ? { key: "finished", label: "Clear the table" } :
    stage === "ended" || stage === "incomplete" ? { key: stage, label: "Start again" } : null;
  // What each shared step does once both seats have tapped.
  const runShared = (key: string) => {
    if (key === "warmup") setStage("notice");
    else if (key === "notice") setStage("meal_a");
    else if (key === "goodnews") setStage("listening_a");
    else if (key === "waiting") setStage("reveal");
    else if (key === "reveal") { setSelected(null); setStage("naming"); }
    else if (key === "naming") { setNamed(true); setStage("complete"); if (hosted) setShare("private"); if (corner) loadEarlier(); }
    else if (key === "save") savePlate();
    // The replay's Clear the table ends the replay (Watch again) rather than starting a live table.
    else if (key === "clear" && replay) setReplayFinished(true);
    else reset();
  };
  const pressShared = (slot: Slot) => {
    if (sharedStep && !sharedStep.disabled) seatsReady.tap(sharedStep.key, slot, () => runShared(sharedStep.key));
  };
  const sharedButton = (slot?: Slot) => sharedStep && <SeatButtons step={sharedStep} tapped={seatsReady.tapped(sharedStep.key)} slot={slot} onTap={pressShared} />;
  // Either person's "Keep it just for us" keeps the plate private for both, even after the other agreed.
  const keepPrivate = () => { seatsReady.clear(); setShare("private"); };
  const shareButtons = (slot?: Slot) => <div className="action-row">
    {share === "undecided" ? sharedButton(slot) :
      <button className="primary-button" disabled={share === "saving"} onClick={savePlate}>{share === "saving" ? "Saving…" : "Try again"}</button>}
    <button className="secondary-button" disabled={share === "saving"} onClick={keepPrivate}>Keep it just for us</button>
  </div>;

  const continueButton = sharedButton();
  const goodNews = <>
    {corner ? <p>Take turns, out loud. Not recorded.</p> : <>
      <p>Take turns, out loud. Listener: tell them what part of it made you happy for them.</p>
      <p className="supporting-copy">This part isn&apos;t typed or recorded. Your plate is being drawn while you talk.</p>
    </>}
    {sharedButton()}
  </>;

  // Pass cancels anything still running for this encounter, including a speech drain in progress.
  const passTurn = () => { if (turn && !finishing) { run.current += 1; setPassPending(null); setMissing(turn); setStage("incomplete"); } };
  const passConfirm = turn && passPending === turn && <div className="pass-confirm" role="group" aria-label="Pass confirmation">
    <p>Passing means no plate for either of you.</p>
    <div className="action-row">
      <button className="secondary-button" disabled={finishing} onClick={passTurn}>Pass</button>
      <button className="secondary-button" onClick={() => setPassPending(null)}>Keep going</button>
    </div>
  </div>;
  const turnForm = turn && info && <>
    <p>{corner ? info.kind === "meal" ? "The person, the kitchen, the table." : "The detail you choose stays beside your plate." :
      info.kind === "meal" ? "Tell us about the person, the kitchen, or the table. A smell, a texture, something somebody said." : speechOn ? "Tell your partner directly. The detail you choose stays beside your plate." : "Say it to your partner first, then type it here. The detail you choose stays beside your plate."}</p>
    {info.kind === "meal" && !corner && <p className="listener-prompt">{seat(other(info.slot))}: when they press Done, ask them one question about that person.</p>}
    {speechOn ? <SpeechTurn capture={capture} snapshot={speechSnap} seat={info.slot} onResume={() => { setSpeechNote(""); void capture.startTurn(turn, info.slot); }} /> :
    <label className="turn-field">
      <span>{seat(info.slot)} · {info.kind === "meal" ? "your meal memory" : "what stayed with you, and why"}</span>
      <textarea key={turn} ref={fieldRef} value={texts[turn]} rows={corner ? 2 : 6} maxLength={2500}
        onChange={(event) => setTexts((current) => ({ ...current, [turn]: event.target.value }))}
        onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) done(turn); }} />
    </label>}
    {speechNote && <p role="status">{speechNote}</p>}
    <div className="action-row">
      {speechOn ? <button className="primary-button" disabled={finishing || speechSnap.state === "starting"} onClick={() => speechDone(turn)}>
        {finishing ? turn === "listening_b" ? "Stopping recording…" : "Finishing…" : "Done"}</button> :
        <button className="primary-button" disabled={texts[turn].trim().length < 3} onClick={() => done(turn)}>Done</button>}
      <button className="secondary-button" disabled={finishing} onClick={() => setPassPending(turn)}>Pass</button>
      {speechOn && <button className="quiet-button" disabled={finishing} onClick={typeInstead}>Type instead</button>}
    </div>
    {passConfirm}
    {info.kind === "listening" && <p className="supporting-copy job-line">
      {composition.state === "pending" ? "Claude is drawing your plate from both meal memories while you listen to each other." :
        composition.state === "ready" && plate ? "The food illustration is ready. What you say now shapes the words around it, not the food." :
        composition.state === "ready" ? "Claude flagged the meal memories for review. You'll see why after both responses." :
        composition.state === "error" ? `The plate couldn't be made yet: ${composition.error}` : ""}
    </p>}
  </>;

  // Corner seating splits a turn: the question and Done sit in the plate; the person's words sit in the
  // band along their edge of the mat, at a size they can read.
  const turnDoneButton = turn && (speechOn ?
    <button className="primary-button" disabled={finishing || speechSnap.state === "starting"} onClick={() => speechDone(turn)}>{finishing ? "Finishing…" : "Done"}</button> :
    <button className="primary-button" disabled={texts[turn].trim().length < 3} onClick={() => done(turn)}>Done</button>);
  const turnWords = turn && info && <div className="band-turn">
    <p className="band-hint">{info.kind === "meal" ? "The person, the kitchen, the table." : "The detail you choose stays beside your plate."}</p>
    {speechOn ? <SpeechTurn capture={capture} snapshot={speechSnap} seat={info.slot} onResume={() => { setSpeechNote(""); void capture.startTurn(turn, info.slot); }} /> :
      <label className="turn-field"><span className="band-label">{info.kind === "meal" ? "Your meal memory" : "What stayed with you, and why"}</span>
        <textarea key={turn} ref={fieldRef} value={texts[turn]} rows={info.slot === "A" ? 6 : 3} maxLength={2500}
          onChange={(event) => setTexts((current) => ({ ...current, [turn]: event.target.value }))}
          onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) done(turn); }} /></label>}
    {speechNote && <p role="status">{speechNote}</p>}
    {passConfirm || <div className="band-minor"><button className="quiet-button" disabled={finishing} onClick={() => setPassPending(turn)}>Pass</button>{speechOn && <button className="quiet-button" disabled={finishing} onClick={typeInstead}>Type instead</button>}</div>}
  </div>;
  // An ended or incomplete encounter, or a finished one, always has a way forward.

  const micSetup = <MicSetup capture={capture} snapshot={speechSnap} />;
  // Stages both seats share: the notice, the wait, and the two stopped states.
  const leanNotice = <p>{speechOn ? engine === "deepgram" ? "Only your answers are recorded, and the text goes to Claude to draw one shared plate." :
    "Only your answers are recorded; in Chrome the audio goes to Google to become text, and the text goes to Claude to draw one shared plate." :
    "Your typed answers go to Claude to draw one shared plate."} {hosted ? "Nothing is kept." : "Nothing is saved unless you both agree at the end."} You can pass or end at any time.</p>;
  const noticeCopy = corner ? leanNotice : <>
      {speechOn ? <>
        <p>Next, take turns sharing a meal memory, then tell each other what stayed with you. Claude joins as a third guest: it listens for what your two stories share and draws one plate from both.</p>
        {engine === "deepgram" ? <p>Recording starts when you begin and stops after both listening responses. During each turn, only that person&apos;s microphone is sent to Deepgram, a speech-to-text service, with its model-improvement program turned off. The text is sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. {hosted ? "This online copy doesn't keep your plate." : "Nothing is saved unless, at the end, you both choose to leave your plate on the table for later pairs."}</p> :
          <p>Recording starts when you begin and stops after both listening responses. During each turn, this browser&apos;s speech recognition listens through the microphone; in Chrome, the audio is sent to Google to be turned into text. The text is sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. {hosted ? "This online copy doesn't keep your plate." : "Nothing is saved unless, at the end, you both choose to leave your plate on the table for later pairs."}</p>}
        {/* Corner mode shows this stage on both sides, so the one microphone check sits in the shared centre instead. */}
        {!corner && engine === "deepgram" && micSetup}
      </> : <>
      <p>Next, take turns typing a meal memory, then tell each other what stayed with you and type that too. Claude joins as a third guest: it reads what your two stories share and draws one plate from both.</p>
      <p>When you press Done, your typed words are sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. The microphone stays off. {hosted ? "This online copy doesn't keep your plate." : "Nothing is saved unless, at the end, you both choose to leave your plate on the table for later pairs."}</p>
      </>}
      <p>You can pass or end at any point. A missing turn means no plate is made.</p>
      {!live && <p className="config-note" role="note">{hosted ? <>Live mode needs <code>ANTHROPIC_API_KEY</code> in this host&apos;s settings.</> : <>Live mode needs <code>ANTHROPIC_API_KEY</code> in <code>web/.env.local</code>.</>} The sample at the table works without it.</p>}
  </>;
  const stoppedCopy = <>
    {stage === "incomplete" && <>
      <p>{missing?.startsWith("meal") ? "We need a meal detail from each of you to make a shared plate." : "No listening response shared. The words around the plate need both of you."}</p>
      <p>No plate this time.</p>
    </>}
    {stage === "ended" && <p>The encounter has stopped. Nothing was saved.</p>}
  </>;
  // slot: the seat whose plate shows this (corner seating); none on the stacked phone layout.
  const sharedStage = (slot?: Slot) => <>
    {stage === "goodnews" && goodNews}
    {stage === "notice" && <>{noticeCopy}{sharedButton(slot)}</>}
    {stage === "waiting" && <WaitingPanel lean={corner} composition={composition} story={story} ready={ready}
      revealButton={sharedButton(slot)} onRetryCompose={retryCompose} onRetryStory={retryStory} onReviseMeals={reviseMeals} onReviseListening={reviseListening} />}
    {(stage === "incomplete" || stage === "ended") && <>{stoppedCopy}{sharedButton(slot)}</>}
  </>;

  // viewer: the seat whose band shows the trace, which is then written to them ("What you noticed").
  const traceView = (trace: StoryLayer["traces"][number], viewer?: Slot) => <div className={`story-trace seat-${trace.source_slot.toLowerCase()}`} key={trace.id}>
    <p className="trace-words">{trace.wording === "quotation" ? `“${trace.text}”` : trace.text}</p>
    {viewer ? <p className="trace-by">{trace.listener_slot === viewer ? "What you noticed in their story" : "What they noticed in your story"}</p> :
      <p><span className="seat-name">{seat(trace.source_slot)}&apos;s story</span><br />Noticed by the {seat(trace.listener_slot).toLowerCase()}</p>}
  </div>;
  const motifView = (motif: StoryLayer["motifs"][number], index: number) =>
    <span className="motif-caption" key={index}><Motif motif={motif.key} slot={motif.source_slot} />{motif.reason}</span>;
  const layerToggle = <button className="quiet-button" aria-pressed={layerVisible} onClick={() => setLayerVisible(!layerVisible)}>{layerVisible ? "Hide listening layer" : "Show listening layer"}</button>;
  const layerOff = <p className="layer-off">The listening layer is hidden. The food illustration is unchanged.</p>;

  // In corner mode each seat has its own food buttons, so the note opens on the side that tapped.
  const foodButtons = (from?: Slot) => plate && <div className="food-details" aria-label="Choose a food detail to explore">
    {plate.components.map((item) => <button className="detail-button" data-note-trigger key={item.id} aria-pressed={selected === item.id && (!from || tapSeat === from)}
      onClick={() => { if (from) setTapSeat(from); setSelected(item.id); }}>{item.label}</button>)}
  </div>;
  const noteSection = (viewer?: Slot) => plate && layer && <section className="note-area" aria-label="Plate story note">
    {component ? <PersonalNote component={component} plate={plate} layer={layer} viewer={viewer} headingRef={noteHeadingRef} onClose={closeNote} /> :
      <div className="note-invitation"><h2>Choose a food detail to explore.</h2><p>Its meal memory and the detail the partner noticed will open here, beside the plate.</p></div>}
  </section>;

  const resultActions = (from?: Slot, primaryInPlate = false) => <div className="result-actions">
    {stage === "reveal" && !primaryInPlate && sharedButton()}
    {stage === "naming" && <><p>{primaryInPlate ? "Write its name together on the paper card." : "Write it together on the paper card. The handwritten name stays on your card."}</p>
      {!primaryInPlate && sharedButton()}</>}
    {named && <SharePanel share={share} error={shareError} idSuffix={from ?? ""} replay={replay} lean={corner} buttons={primaryInPlate ? null : shareButtons()} />}
    {!primaryInPlate && share === "saved" && <KeepCode keep={keep} onRetry={savedId ? () => keepDish(savedId) : undefined} />}
    {named && share !== "undecided" && share !== "saving" && <div className="action-row">
      {(status?.moma || !primaryInPlate) && <button className="primary-button" disabled={!status?.moma} onClick={() => { if (from) setTapSeat(from); setSelected(null); setView("moma"); }}>Find our plate at MoMA</button>}
      {/* Corner seating shows earlier dishes on the open table instead. */}
      {!primaryInPlate && <button className="secondary-button" onClick={() => { if (from) setTapSeat(from); setView("earlier"); setSelected(null); setEarlierNote("closed"); loadEarlier(); }}>Meet an earlier plate</button>}
      {stage === "complete" && !primaryInPlate && (share === "saved" || share === "private") && sharedButton()}
    </div>}
    {named && share !== "undecided" && share !== "saving" && !status?.moma && !primaryInPlate && <p className="supporting-copy">MoMA search needs <code>MOMA_API_TOKEN</code> in <code>web/.env.local</code>.</p>}
    {(!named || share === "undecided") && !primaryInPlate && <p className="supporting-copy">{named ? "Naming confirmed. " : ""}This plate lives only on this screen for now. Nothing is saved or published, and no digital title or keepsake link is created.</p>}
  </div>;

  const momaView = plate && <MomaShelf
    searches={plate.collection_search_terms.map((term) => ({ term, component_id: plate.components.find((item) => item.label.toLowerCase().includes(term))?.id ?? "" }))}
    components={plate.components.map(({ id, label }) => ({ id, label }))} combination={plate.combination_explanation}
    thumbnail={<LivePlate shapes={plate.shapes} label="Your plate" />} onBack={() => setView("plate")} />;

  const earlierView = plate && <>
    {earlierList.state === "pending" && <p className="supporting-copy" role="status">Loading earlier plates…</p>}
    {earlierList.state === "error" && <div className="result-actions"><p role="alert">This table&apos;s earlier plates couldn&apos;t be loaded. {earlierList.error}</p>
      <button className="secondary-button" onClick={loadEarlier}>Try again</button></div>}
    {earlierPick && <EarlierPlate plate={earlierPick} index={Math.min(earlierIndex, others.length - 1)} plates={others}
      note={earlierNote} headingRef={noteHeadingRef} onSelect={(index) => { setEarlierIndex(index); setEarlierNote("closed"); }}
      onNote={setEarlierNote} onClose={closeNote} footer={<BackToPlate plate={plate} onBack={backToPlate} />} />}
    {showFictional && <div className="table-scene">
      <figure className="plate-figure">
        <FoodIllustration earlier />
        <figcaption>Fictional example · authored soup/bread illustration</figcaption>
        <p className="supporting-copy">No pair has left a plate at this table yet, so this fictional plate shows how it works.</p>
        <button className="secondary-button earlier-selector" data-note-trigger onClick={() => setEarlierNote("overview")}>Select this earlier plate</button>
      </figure>
      <section className="note-area" aria-label="Earlier plate note">
        {earlierNote !== "closed" ? <div className="open-note">
          <div className="note-toolbar"><p>{earlierPlate.sample.label}</p><button className="quiet-button" onClick={closeNote}>Close</button></div>
          <h2 ref={noteHeadingRef} tabIndex={-1}>{earlierNote === "overview" ? "Soup and bread" : "How this plate began"}</h2>
          {earlierNote === "overview" ? <>
            <p>{earlierPlate.combination_explanation}</p>
            <button className="secondary-button" onClick={() => setEarlierNote("origins")}>Meet the two stories</button>
          </> : <>
            {earlierPlate.origins.map((origin) => <section key={origin.slot}><h3>Story {origin.slot}</h3><p>{origin.summary}</p></section>)}
            <button className="secondary-button" onClick={() => setEarlierNote("overview")}>Plate overview</button>
          </>}
        </div> : <div className="note-invitation"><h2>Choose a plate to discover its stories.</h2><p>This preview includes one fictional earlier plate.</p></div>}
      </section>
      <BackToPlate plate={plate} onBack={backToPlate} />
    </div>}
    {!earlierPick && !showFictional && <BackToPlate plate={plate} onBack={backToPlate} />}
  </>;

  // Nothing to end before the encounter starts, or once it has stopped.
  const endControls = !result && !["warmup", "incomplete", "ended"].includes(stage) && <div className="end-controls">
    {endPending ? <div role="group" aria-label="End encounter confirmation"><p>End this encounter?</p><div className="action-row">
      <button className="secondary-button" onClick={() => setEndPending(false)}>Keep going</button>
      <button className="secondary-button" onClick={() => { run.current += 1; seatsReady.clear(); setEndPending(false); setStage("ended"); }}>End encounter</button></div></div> :
      <button className="quiet-button" onClick={() => setEndPending(true)}>End encounter</button>}
  </div>;

  const plateFigure = plate && <LivePlate stitchIn shapes={plate.shapes} selected={selected} label={`Shared plate drawn by Claude: ${plate.components.map((item) => item.label).join(", ")}`} />;
  const plateCaption = <figcaption>{replay ? "Replay plate, drawn from authored test data" : "Drawn by Claude from your two meal memories"} · an artwork, not a recipe</figcaption>;

  const statusBar = <div className="encounter-status">
    <p>{speechOn ? <CaptureStatus snapshot={speechSnap} /> : <strong>Microphone off · typed mode</strong>}
      {(!tableMode || (!live && !replay && (status || statusTried))) && <span>{replay ? "Authored test memories and an authored plate. Nothing is sent to Claude, recorded or saved." : status ? live ? `${speechOn ? engine === "deepgram" ? "Deepgram turns each spoken turn into text, which goes" : "The browser's speech recognition turns each spoken turn into text, which goes" : "Typed words go"} to Claude (${status.model}) to compose the plate. Pilot allowance left: $${status.budget.remaining.toFixed(2)} of $${status.budget.limit.toFixed(2)}.${speechOn && engine === "deepgram" ? ` Speech allowance left: $${status.speech.budget.remaining.toFixed(2)} of $${status.speech.budget.limit.toFixed(2)}.` : ""}` :
        hosted ? "Claude isn't connected on this host. Add ANTHROPIC_API_KEY in the host's settings, then reload." : "Claude isn't connected. Add ANTHROPIC_API_KEY to web/.env.local, save, then reload this page." :
        statusTried ? serverDown : "Checking the local server…"}</span>}</p>
    <div className="status-actions">
      {!tableMode && !narrow && <a className="quiet-link" href="/table-mode">Table mode</a>}
      {!tableMode && <button className="quiet-button" onClick={reset}>Start over</button>}
    </div>
  </div>;

  const replayNote = replay && <p className="replay-label" role="note">{replayLabel}{replayFinished ? " · finished" : ""}</p>;
  const nextPair = tableMode && (replay ? <button className="next-pair" onClick={leaveReplay}>Next pair</button> :
    <NextPair inProgress={!["warmup", "notice", "finished", "ended", "incomplete"].includes(stage) && !(stage === "complete" && share !== "undecided" && share !== "saving")}
      saved={share === "saved"} onConfirm={reset} />);
  // A server that never answered also needs the line: otherwise nothing explains the disabled Begin.
  const statusNeeded = (speechOn && ["recording", "interrupted", "unavailable"].includes(speechSnap.state)) || (!live && !replay && (!!status || statusTried));

  // Corner seating: the idle countdown sits at the top of both bands, so each person reads it upright and it never covers a plate.
  const idleNote = (slot: Slot) => idleLimit !== null && idleLeft !== null &&
    <p className="idle-note" role={slot === "B" ? "status" : undefined}>The table returns to the start in {idleLeft} seconds. Touch anywhere to stay.</p>;

  // One seat's side of the table: its dish, its turn, its own listening trace, and (in corner mode) what it opened.
  const seatPanel = (slot: Slot) => {
    const isTurn = info?.slot === slot;
    const own = layer?.traces.filter((trace) => trace.listener_slot === slot) ?? [];
    const ownMotifs = layer?.motifs.filter((motif) => motif.source_slot !== slot) ?? [];
    const main = (info?.slot ?? tapSeat) === slot;
    const viewHere = !!result && view !== "plate" && tapSeat === slot;
    const noteHere = !!result && view === "plate" && !!selected && tapSeat === slot;
    const traces = result && (layerVisible ? <>{own.map((trace) => traceView(trace))}
      {ownMotifs.length > 0 && <div className="layer-controls">{ownMotifs.map(motifView)}</div>}</> : layerOff);
    if (corner) {
      const stopped = stage === "ended" || stage === "incomplete";
      // Inside the plate, before the dish: the question and the one button that moves on. Nothing else.
      // Once the dish is in the plate, the plate shows only the dish; its button moves to the words.
      const action = !result || viewHere ? null :
        named && (share === "undecided" || share === "saving" || share === "error") ? shareButtons(slot) :
        replay && replayFinished ? <button className="primary-button" onClick={() => window.location.reload()}>Watch again</button> : sharedButton(slot);
      const inside = viewHere || result ? null :
        stage === "warmup" || stage === "notice" ? <>{heading("plate", main)}{sharedButton(slot)}</> :
        turn && info ? isTurn ? <>{heading("plate", true)}{turnDoneButton}{speechOn && speechSnap.state === "recording" && <p className="plate-recording"><span aria-hidden="true">●</span> Recording</p>}</> : <h2 className="panel-title">Listen</h2> :
        stage === "goodnews" || stopped ? <>{heading("plate", main)}{sharedButton(slot)}</> :
        <>{heading("plate", main)}{sharedStage(slot)}</>;
      // Beside the setting, after the spoon: their words and notes.
      const words = viewHere ? <>{heading(view, true)}{view === "moma" ? momaView : earlierView}</> : !result ?
        stage === "warmup" ? <p>Answer out loud, briefly. Nothing is recorded yet.</p> :
        stage === "notice" ? <>{noticeCopy}{!live && !replay && (status || statusTried) && <p className="band-reason">Begin stays off until the table is connected. Ask a member of staff.</p>}</> :
        turn && info ? isTurn ? turnWords : <p>{info.kind === "meal" ? "When they finish, ask one question about that person." : "They're telling you what stayed with them from your story."}</p> :
        stage === "goodnews" ? <p>Take turns, out loud. Listener: say what part made you happy for them. Not recorded.</p> :
        stopped ? stoppedCopy : null :
        noteHere ? noteSection(slot) : <>
          {/* While the save question is open, its own heading is the only one. */}
          {!(named && (share === "undecided" || share === "saving" || share === "error")) && heading("plate", main)}
          {stage === "reveal" && <>{own.map((trace) => traceView(trace, slot))}{foodButtons(slot)}</>}
          {stage !== "reveal" && resultActions(slot, true)}
          {share === "saved" && <KeepCode keep={keep} onRetry={savedId ? () => keepDish(savedId) : undefined} />}
          {action && <div className="band-action">{action}</div>}
        </>;
      return <section className={`seat-panel seat-${slot.toLowerCase()} plate-seat`} aria-label={`${seat(slot)} · ${slot}`}>
        <div className="seat-place">
          <CutleryArt slot={slot} side="left" />
          <div className={`seat-plate${result ? " has-dish" : ""}`}>
            <PlateArt slot={slot} progress={progress} food={result && plate ? plate.shapes : undefined} selected={tapSeat === slot ? selected : null}
              label={plate ? `Shared plate drawn by Claude: ${plate.components.map((item) => item.label).join(", ")}` : undefined} />
            {/* Keyed by step, so each new question writes itself on and its button rises in. */}
            {inside && <div className="plate-inside" key={`${stage}|${!!result}|${named}|${share}|${replayFinished}|${viewHere}`}>{inside}</div>}
          </div>
          <CutleryArt slot={slot} side="right" />
        </div>
        {/* The person's words and notes sit right after their spoon, straight on the cloth. */}
        <div className="seat-words" key={`${stage}|${view}|${noteHere}|${named}|${share}`}>{idleNote(slot)}{words}</div>
      </section>;
    }
    return <section className={`seat-panel seat-${slot.toLowerCase()}${noteHere || viewHere ? " seat-open" : ""}`} aria-label={`${seat(slot)} · ${slot}`}>
      {/* The seat's own setting on its placemat. Once the dish is ready, it is painted inside this plate too. */}
      <div className="seat-dish">
        <TableSettings progress={progress} only={slot} mat={!corner} food={corner && result && plate ? plate.shapes : undefined}
          selected={tapSeat === slot ? selected : null} label={plate ? `Shared plate drawn by Claude: ${plate.components.map((item) => item.label).join(", ")}` : undefined} />
        {corner && result && <div className="seat-dish-caption">{plateCaption}</div>}
      </div>
      {corner ? <div className="seat-main">
        {viewHere ? <>{heading(view, true)}{view === "moma" ? momaView : earlierView}</> :
          !result ? <>
            {stage === "warmup" ? <>{heading("plate", main)}{continueButton}</> :
              turn && info ? isTurn ? <>{heading("plate", true)}{turnForm}</> : <div className="seat-waiting">
                <h2 className="panel-title">{seat(info.slot)} is {speechOn ? "speaking" : "typing"}</h2>
                <p>{speechOn ? info.kind === "meal" ? `Listen to the ${seat(info.slot).toLowerCase()}'s meal memory.` : `Listen to what stayed with the ${seat(info.slot).toLowerCase()} from your story.` :
                  info.kind === "meal" ? `Listen while the ${seat(info.slot).toLowerCase()} writes their meal memory.` : `The ${seat(info.slot).toLowerCase()} is writing what stayed with them from your story.`}</p>
              </div> : <>{heading("plate", main)}{sharedStage(slot)}</>}
          </> : <>
            <div className="seat-column">
              <div className="seat-story">{heading("plate", main)}{!noteHere && traces}{!noteHere && <div className="layer-controls">{layerToggle}</div>}</div>
              <div className="seat-actions">{foodButtons(slot)}{resultActions(slot)}</div>
            </div>
            {noteHere && noteSection()}
          </>}
      </div> : <div className="seat-main">
        {isTurn && <>{heading("plate", true)}{turnForm}</>}
        {traces}
      </div>}
    </section>;
  };

  return <div className={`encounter live-encounter${tableMode ? " table-mode" : ""}${corner ? " corner-mode" : seats ? " stacked-mode" : ""}`} onClickCapture={(event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>("button[data-note-trigger]");
    if (button) noteOpenerRef.current = button;
  }} onKeyDown={(event) => {
    if (event.key === "Escape" && (selected || earlierNote !== "closed")) { event.preventDefault(); closeNote(); }
  }}>
    {/* Corner seating keeps the cloth clean (#34), so the traces only render, and fetch, on the stacked phone layout. */}
    {tableMode && !corner && <ClothTraces version={savedId ?? "none"} load={backend.listPlates} />}
    {!corner && replayNote}
    {!corner && statusBar}
    {!corner && nextPair}
    {fallback && <p className="speech-fallback" role="alert">{fallback}</p>}
    {!corner && idleLimit !== null && idleLeft !== null && <p className="idle-banner" role="status">The table returns to the start in {idleLeft} seconds. Touch anywhere to stay.</p>}

    {corner && <div className="seats-layout corner">
      {seatPanel("A")}
      <div className="corner-shared">
        {stage === "notice" && speechOn && engine === "deepgram" && micSetup}
        {/* After naming, earlier pairs' dishes run in one stream across the open table, under the settings. */}
        {/* D34: never while "Leave your plate on the table?" is open; only once they've agreed or kept it private. */}
        {named && (share === "saved" || share === "private") && earlierList.state === "ready" && <EarlierFeed plates={others} />}
      </div>
      {seatPanel("B")}
    </div>}
    {/* Parth's clean table (December 1): only the settings, the words and earlier dishes show. The status line
        appears only when it needs attention (microphone failed, Claude not connected) or while recording;
        the replay label and the operator's controls sit small in the bottom-right corner, out of the dish area. */}
    {corner && <div className="table-corner">
      {statusNeeded && statusBar}
      {replayNote}
      <div className="table-corner-controls">{endControls}{nextPair}</div>
    </div>}

    {!corner && seats && <div className="seats-layout stacked">
      {seatPanel("A")}
      <div className="stacked-shared">
        {result && view !== "plate" ? <>{heading(view, true)}{view === "moma" ? momaView : earlierView}</> : <>
          {!turn && heading("plate", true)}
          {!result && <>{settingsShown && <Candle lit={lit} />}{stage === "warmup" ? continueButton : sharedStage()}</>}
          {result && <>
            <figure className="plate-figure">{plateFigure}{plateCaption}<div className="layer-controls">{layerToggle}</div></figure>
            {foodButtons()}
            {selected && noteSection()}
            {resultActions()}
          </>}
        </>}
      </div>
      {seatPanel("B")}
      {endControls}
    </div>}

    {edge && <div className="table-edge" aria-hidden="true">
      <TableSettings progress={progress} only="A" />
      <Candle lit={lit || !!result} />
      <TableSettings progress={progress} only="B" />
    </div>}

    {named && plate && <div ref={keepsakeRef} className="keepsake-source" hidden aria-hidden="true">
      {/* One shared keepsake uses the right seat's border, from this encounter's actual setting. */}
      <PlateArt slot="B" progress={progress} food={plate.shapes} />
    </div>}

    {!seats && <div className={edge ? "table-surface" : "table-flow"}>
      {heading(view, true)}
      {!result && view === "plate" && <div className={!edge && settingsShown && stage !== "warmup" ? "pre-reveal with-settings" : "pre-reveal"} inert={endPending || undefined}>
        {stage === "warmup" && <>{!edge && <TableSettings progress={progress} />}{continueButton}</>}
        {stage !== "warmup" && <div className="pre-reveal-main">{turnForm}{sharedStage()}</div>}
        {!edge && settingsShown && stage !== "warmup" && <TableSettings progress={progress} compact />}
      </div>}

      {result && plate && layer && view === "plate" && <div className="table-scene">
        <figure className="plate-figure">
          {plateFigure}
          {plateCaption}
          <div className="story-layer" aria-label="Listening-driven story layer">
            {layerVisible ? layer.traces.map((trace) => traceView(trace)) : layerOff}
          </div>
          <div className="layer-controls">{layerToggle}{layerVisible && layer.motifs.map(motifView)}</div>
          {foodButtons()}
        </figure>
        {noteSection()}
        {resultActions()}
      </div>}

      {result && view === "moma" && momaView}
      {result && view === "earlier" && earlierView}
      {endControls}
    </div>}
  </div>;
}

function WaitingPanel({ lean = false, composition, story, ready, revealButton, onRetryCompose, onRetryStory, onReviseMeals, onReviseListening }: {
  lean?: boolean; composition: Job<Composition>; story: Job<StoryLayer>; ready: boolean;
  revealButton: React.ReactNode; onRetryCompose: () => void; onRetryStory: () => void; onReviseMeals: () => void; onReviseListening: () => void;
}) {
  // Only the flagged part is sent again: the meal memories for the plate, the listening responses for the layer.
  const plateFlagged = composition.data?.status === "needs_review";
  const review = composition.data?.status === "needs_review" ? composition.data.review_reason : story.data?.status === "needs_review" ? story.data.review_reason : null;
  return <div className="waiting-panel">
    {!lean && <ul className="job-list">
      <li><strong>Food illustration</strong> · {composition.state === "pending" ? "Claude is still drawing it." : composition.state === "error" ? "It couldn't be made." :
        composition.data?.status === "needs_review" ? "Held for review." : "Ready."}</li>
      <li><strong>Listening layer</strong> · {story.state === "idle" ? "Starts once the plate is ready." : story.state === "pending" ? "Claude is writing what each of you noticed." :
        story.state === "error" ? "It couldn't be written." : story.data?.status === "needs_review" ? "Held for review." : "Ready."}</li>
    </ul>}
    {review && <><p role="alert">Claude flagged this: {review}</p>
      {plateFlagged ? <><p>No plate is shown in its place. You can revise the meal memories (this sends them again) or end.</p>
        <button className="secondary-button" onClick={onReviseMeals}>Revise the meal memories</button></> :
        <><p>Your plate is kept. You can say again what stayed with you (this sends only that) or end.</p>
        <button className="secondary-button" onClick={onReviseListening}>Revise what stayed with you</button></>}</>}
    {composition.state === "error" && <><p role="alert">{composition.error}</p><button className="primary-button" onClick={onRetryCompose}>Try again</button></>}
    {story.state === "error" && <><p role="alert">{story.error}</p><button className="primary-button" onClick={onRetryStory}>Try again</button></>}
    {ready ? revealButton :
      !review && composition.state !== "error" && story.state !== "error" && !lean && <p className="supporting-copy" role="status">The microphone is off. This usually takes under a minute.</p>}
  </div>;
}

// viewer: the seat whose band shows the note (corner seating), so the note speaks to them: "You remembered", "What they noticed".
function PersonalNote({ component, plate, layer, viewer, headingRef, onClose }: {
  component: Composition["components"][number]; plate: Composition; layer: StoryLayer; viewer?: Slot;
  headingRef: React.RefObject<HTMLHeadingElement | null>; onClose: () => void;
}) {
  const origin = plate.origins.find((item) => item.slot === component.source_slot);
  const listener = other(component.source_slot);
  const trace = layer.traces.find((item) => item.listener_slot === listener);
  const storyHeading = viewer ? component.source_slot === viewer ? "You remembered" : "They remembered" : `From the ${seat(component.source_slot).toLowerCase()}'s story`;
  const noticedHeading = viewer ? listener === viewer ? "What you noticed" : "What they noticed" : `What the ${seat(listener).toLowerCase()} noticed`;
  return <div className="open-note">
    <div className="note-toolbar"><p>Personal note · typed live</p><button className="quiet-button" onClick={onClose}>Close</button></div>
    <h2 ref={headingRef} tabIndex={-1}>{component.label}</h2>
    <section><h3 className={`seat-name seat-${component.source_slot.toLowerCase()}`}>{storyHeading}</h3>
      {origin?.summary && <p>{origin.summary}</p>}
      <p className="typed-words">In their words: “{component.evidence_quote}”</p></section>
    {trace && <section><h3 className={`seat-name seat-${listener.toLowerCase()}`}>{noticedHeading}</h3>
      <p>{trace.text}</p>
      <p>{trace.explanation}</p></section>}
    <p className="note-interpretation">Interpretation: {plate.combination_explanation}</p>
    <p className="supporting-copy">Food history isn&apos;t available for this detail.</p>
  </div>;
}

function BackToPlate({ plate, onBack }: { plate: Composition; onBack: () => void }) {
  return <div className="result-actions"><div className="own-return">
    <span className="return-thumbnail"><LivePlate shapes={plate.shapes} label="Your plate" /></span>
    <button className="primary-button" onClick={onBack}>Back to our plate</button>
  </div></div>;
}

// The painted dish as a PNG (base64), drawn from the plate on screen, so the keepsake is exactly what they saw.
async function dishPng(svg: SVGSVGElement, size = 1024): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // An SVG drawn as an image can't fetch anything, so the museum rim is carried inside it.
  await Promise.all([...clone.querySelectorAll("image")].map(async (node) => {
    const href = node.getAttribute("href");
    if (!href || href.startsWith("data:")) return;
    const rim = new Image();
    rim.src = href;
    await rim.decode().catch(() => { throw new Error("The plate's rim didn't load."); });
    const canvas = document.createElement("canvas");
    canvas.width = rim.naturalWidth; canvas.height = rim.naturalHeight;
    canvas.getContext("2d")?.drawImage(rim, 0, 0);
    node.setAttribute("href", canvas.toDataURL("image/jpeg", 0.9));
  }));
  clone.setAttribute("width", String(size));
  clone.setAttribute("height", String(size));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't draw the dish.");
    // PlateArt already has a transparent background. A second circular crop would cut off its rim.
    context.drawImage(image, 0, 0, size, size);
    return canvas.toDataURL("image/png").split(",")[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

// The QR code that opens the dish on a phone on the same Wi-Fi. Path data comes from the local server.
function KeepCode({ keep, onRetry }: { keep: { state: string; data?: Keepsake; error?: string }; onRetry?: () => void }) {
  if (keep.state === "none") return null; // the replay keeps nothing, and its label already says so
  if (keep.state === "pending") return <p className="keep-note" role="status">Making your code…</p>;
  if (keep.state === "error") return <div className="keep-note"><p role="alert">The code couldn&apos;t be made. {keep.error}</p>
    {onRetry && <button className="secondary-button" onClick={onRetry}>Try again</button>}</div>;
  if (keep.state !== "ready" || !keep.data) return null;
  const { size, d } = keep.data.qr;
  return <figure className="keep-code">
    <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label="QR code to keep your dish on your phone" shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#ffffff" />
      <path d={d} fill="#1f2a1c" />
    </svg>
    <figcaption>Scan to keep your dish</figcaption>
  </figure>;
}

// A shared step's button (D33). With a slot: that seat's own button, which waits after its tap while the
// other seat's is unchanged. Without (the stacked phone layout): one button per seat, side by side.
function SeatButtons({ step, tapped, slot, onTap }: { step: { label: string; waiting?: string; disabled?: boolean; secondary?: boolean }; tapped: Record<Slot, boolean>; slot?: Slot; onTap: (slot: Slot) => void }) {
  // After one seat taps, its button breathes while it waits and the other seat's button rings gently.
  const state = (seatSlot: Slot) => tapped[seatSlot] ? " is-waiting" : tapped[seatSlot === "A" ? "B" : "A"] && !step.disabled ? " is-nudged" : "";
  const one = (seatSlot: Slot, text: string) => <button key={seatSlot} className={`${step.secondary ? "secondary-button" : "primary-button"}${state(seatSlot)}`} disabled={step.disabled || tapped[seatSlot]}
    onClick={() => onTap(seatSlot)}>{tapped[seatSlot] ? step.waiting ?? "Ready · waiting for them" : text}</button>;
  return slot ? one(slot, step.label) : <div className="action-row">{one("A", `${step.label} · left seat`)}{one("B", `${step.label} · right seat`)}</div>;
}

// buttons: the agree and keep-private buttons, or null where each seat's plate holds its own.
function SharePanel({ share, error, idSuffix, replay, lean = false, buttons }: { share: Share; error: string; idSuffix: string; replay: boolean; lean?: boolean; buttons: React.ReactNode }) {
  if (share === "saved" && replay) return <p className="share-result" role="status">Both agreed.</p>;
  if (share === "saved" && lean) return <p className="share-result" role="status">Saved. Later pairs can open your plate.</p>;
  if (share === "saved") return <p className="share-result" role="status">Saved. Later pairs at this table can open your plate. It&apos;s kept on this computer only; ask a member of staff if you&apos;d like it removed.</p>;
  if (share === "private") return <p className="share-result" role="status">{lean ? "Kept just for you. Nothing was saved." : "Kept just for you. Nothing was saved, and your plate leaves this screen when the table is cleared."}</p>;
  if (lean) return <section className="share-panel" aria-labelledby={`share-heading${idSuffix}`}>
    <h2 id={`share-heading${idSuffix}`}>Leave your plate on the table?</h2>
    <p>If you both agree, the drawing and short summaries stay here for later pairs, and you can keep the dish on your phone. Your full answers are never saved.</p>
    {share === "error" && <p role="alert">Not saved yet. {error}</p>}
    {buttons}
  </section>;
  return <section className="share-panel" aria-labelledby={`share-heading${idSuffix}`}>
    <h2 id={`share-heading${idSuffix}`}>Leave our plate on the table for the next pairs?</h2>
    <p>If you both agree, this computer keeps the drawing, the food names, a short paraphrase of each memory, how they were combined, the paraphrased details you noticed in each other&apos;s stories, the drawings beside them, and the time it was saved.</p>
    <p>Your full typed answers and the fields marked as exact quotes aren&apos;t saved. The summaries can still contain personal details, so review both stories before agreeing. The saved plate stays on this computer; saving doesn&apos;t publish it online.</p>
    {share === "error" && <p role="alert">Your plate hasn&apos;t been saved yet. {error}</p>}
    {buttons}
  </section>;
}

const savedTime = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" });
const foodsLine = (plate: SavedPlate) => plate.components.map((item) => item.label).join(" · ");

function EarlierPlate({ plate, plates, index, note, headingRef, onSelect, onNote, onClose, footer }: {
  plate: SavedPlate; plates: SavedPlate[]; index: number; note: "closed" | "overview" | "origins";
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onSelect: (index: number) => void; onNote: (note: "overview" | "origins") => void; onClose: () => void; footer: React.ReactNode;
}) {
  const label = `Earlier pair at this table · saved ${savedTime(plate.saved_at)}`;
  return <div className="table-scene">
    <figure className="plate-figure">
      <LivePlate shapes={plate.shapes} label={`Earlier plate drawn by Claude: ${plate.components.map((item) => item.label).join(", ")}`} />
      <figcaption>{label} · drawn by Claude from their two meal memories</figcaption>
      <div className="action-row earlier-nav">
        <button className="secondary-button" disabled={index === 0} onClick={() => onSelect(index - 1)}>Newer plate</button>
        <span className="supporting-copy" aria-live="polite">Plate {index + 1} of {plates.length}</span>
        <button className="secondary-button" disabled={index === plates.length - 1} onClick={() => onSelect(index + 1)}>Older plate</button>
      </div>
      <button className="secondary-button earlier-selector" data-note-trigger aria-pressed={note !== "closed"} onClick={() => onNote("overview")}>Select this earlier plate</button>
      <div className="earlier-strip" aria-label="Earlier plates, newest first">
        {plates.map((item, i) => <button key={item.id} className="earlier-thumb" aria-pressed={i === index} onClick={() => onSelect(i)}
          aria-label={`Earlier plate ${i + 1}: ${foodsLine(item)}`}><LivePlate shapes={item.shapes} label="" /></button>)}
      </div>
    </figure>
    <section className="note-area" aria-label="Earlier plate note">
      {note !== "closed" ? <div className="open-note">
        <div className="note-toolbar"><p>{label}</p><button className="quiet-button" onClick={onClose}>Close</button></div>
        <h2 ref={headingRef} tabIndex={-1}>{note === "overview" ? "An earlier plate" : "How this plate began"}</h2>
        {note === "overview" ? <>
          <p className="typed-words">{foodsLine(plate)}</p>
          <p>{plate.combination_explanation}</p>
          <button className="secondary-button" onClick={() => onNote("origins")}>Meet the two stories</button>
        </> : <>
          {plate.origins.map((origin) => {
            const foods = plate.components.filter((item) => item.source_slot === origin.slot).map((item) => item.label).join(", ");
            const noticed = plate.traces.find((trace) => trace.source_slot === origin.slot);
            return <section key={origin.slot}><h3 className={`seat-name seat-${origin.slot.toLowerCase()}`}>Story {origin.slot} · {foods}</h3>
              <p>{origin.summary} <span className="wording-tag">paraphrase</span></p>
              {noticed && <p className="supporting-copy">Their partner noticed: {noticed.text ? `${noticed.text} ` : ""}{noticed.explanation}</p>}
            </section>;
          })}
          <p className="note-interpretation">Interpretation: {plate.combination_explanation}</p>
          <button className="secondary-button" onClick={() => onNote("overview")}>Plate overview</button>
        </>}
      </div> : <div className="note-invitation"><h2>Choose a plate to discover its stories.</h2><p>Each plate here was left by an earlier pair who both agreed to share it.</p></div>}
    </section>
    {footer}
  </div>;
}

// Operator-only reset. Hold for 1.5 seconds (or press Enter/Space with a keyboard), then confirm.
function NextPair({ inProgress, saved, onConfirm }: { inProgress: boolean; saved: boolean; onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [holding, setHolding] = useState(false);
  const timer = useRef<number | null>(null);
  const stop = () => { if (timer.current) window.clearTimeout(timer.current); timer.current = null; setHolding(false); };
  const start = () => { stop(); setHolding(true); timer.current = window.setTimeout(() => { setHolding(false); setConfirming(true); }, 1500); };
  useEffect(() => stop, []);
  if (confirming) return <div className="next-pair next-pair-confirm" role="alertdialog" aria-label="Clear the table for the next pair">
    <p><strong>Clear the table for the next pair?</strong></p>
    <p>{inProgress ? "This pair hasn't finished. Their typed words and plate will be cleared and nothing will be saved." :
      saved ? "Their plate stays saved for later pairs." : "Their plate leaves the screen. It wasn't saved."}</p>
    <div className="action-row">
      <button className="secondary-button" autoFocus onClick={() => setConfirming(false)}>Keep this pair</button>
      <button className="secondary-button" onClick={() => { setConfirming(false); onConfirm(); }}>Clear the table</button>
    </div>
  </div>;
  return <button className={holding ? "next-pair next-pair-holding" : "next-pair"} aria-label="Next pair (operator): hold to clear the table"
    onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(event) => event.preventDefault()}
    onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setConfirming(true); } }}>
    Next pair
  </button>;
}
