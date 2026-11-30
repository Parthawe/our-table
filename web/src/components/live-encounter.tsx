"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LivePlate, Motif } from "./live-plate";
import { MomaShelf } from "./moma-shelf";
import { FoodIllustration } from "./sample-encounter";
import { earlierPlate } from "../lib/sample-data";
import type { Composition, LiveStatus, SavedPlate, Slot, StoryLayer } from "../lib/live-types";
import { CaptureStatus, MicSetup, SpeechTurn, useSpeechCapture } from "./speech-capture";
import { captureCommand, turnText } from "../lib/speech/capture";

type Turn = "meal_a" | "meal_b" | "listening_a" | "listening_b";
type Stage = "warmup" | "notice" | Turn | "waiting" | "reveal" | "naming" | "complete" | "finished" | "incomplete" | "ended";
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
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

async function post<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
  if (!response.ok) throw new Error(json.error ?? "The request failed.");
  return json as T;
}

export default function LiveEncounter({ tableMode = false, idleSeconds = 180 }: { tableMode?: boolean; idleSeconds?: number }) {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [stage, setStage] = useState<Stage>("warmup");
  const [texts, setTexts] = useState(emptyTexts);
  const [missing, setMissing] = useState<Turn | null>(null);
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
  // Live speech: on when DEEPGRAM_API_KEY is set, until this encounter switches to typing.
  const { capture, snapshot: speechSnap } = useSpeechCapture();
  const [typedOnly, setTypedOnly] = useState(false);
  const [fallback, setFallback] = useState("");
  const [finishing, setFinishing] = useState(false);
  const run = useRef(0);
  const requestIds = useRef({ compose: newId("compose"), story: newId("story") });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const noteHeadingRef = useRef<HTMLHeadingElement>(null);

  const refreshStatus = useCallback(() => {
    fetch("/api/live/status", { cache: "no-store" }).then((r) => r.json()).then((data) => { if (!data.error) setStatus(data); }).catch(() => undefined);
  }, []);
  useEffect(refreshStatus, [refreshStatus]);
  useEffect(() => { headingRef.current?.focus(); }, [stage, view]);
  useEffect(() => { if (selected || earlierNote !== "closed") noteHeadingRef.current?.focus(); }, [selected, earlierNote]);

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
    post<StoryLayer>("/api/live/story", {
      requestId: requestIds.current.story, mealA: t.meal_a.trim(), mealB: t.meal_b.trim(),
      listeningA: t.listening_a.trim(), listeningB: t.listening_b.trim(),
      components: plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
    }).then((data) => { if (token === run.current) setStory({ state: "ready", data }); })
      .catch((error: Error) => { if (token === run.current) setStory({ state: "error", error: error.message }); })
      .finally(refreshStatus);
  }, [refreshStatus]);

  const startCompose = useCallback((mealA: string, mealB: string) => {
    const token = run.current;
    setComposition({ state: "pending" });
    post<Composition>("/api/live/compose", { requestId: requestIds.current.compose, mealA, mealB })
      .then((data) => {
        if (token !== run.current) return;
        setComposition({ state: "ready", data });
        if (data.status === "ok") { plateRef.current = data; maybeStartStory(); }
      })
      .catch((error: Error) => { if (token === run.current) setComposition({ state: "error", error: error.message }); })
      .finally(refreshStatus);
  }, [refreshStatus, maybeStartStory]);

  const plate = composition.state === "ready" && composition.data?.status === "ok" ? composition.data : null;

  const clearJobs = () => {
    run.current += 1;
    requestIds.current = { compose: newId("compose"), story: newId("story") };
    plateRef.current = null; listeningDoneRef.current = false; storyStartedRef.current = false;
    setComposition({ state: "idle" }); setStory({ state: "idle" });
  };

  const reset = () => {
    clearJobs(); textsRef.current = emptyTexts;
    setStage("warmup"); setTexts(emptyTexts); setMissing(null);
    setView("plate"); setSelected(null); setEarlierNote("closed");
    setLayerVisible(true); setNamed(false); setEndPending(false);
    setShare("undecided"); setShareError(""); setSavedId(null);
    setEarlierList({ state: "idle" }); setEarlierIndex(0); setIdleLeft(null);
    setTypedOnly(false); setFallback(""); setFinishing(false); void capture.reset();
  };
  const resetRef = useRef(reset);
  useEffect(() => { resetRef.current = reset; });

  const done = (turn: Turn, spoken?: string) => {
    const next = spoken === undefined ? texts : { ...texts, [turn]: spoken };
    if (stage !== turn || next[turn].trim().length < 3) return;
    const index = turnOrder.indexOf(turn);
    textsRef.current = next;
    if (spoken !== undefined) setTexts(next);
    if (turn === "meal_b") startCompose(next.meal_a.trim(), next.meal_b.trim());
    setStage(index < 3 ? turnOrder[index + 1] : "waiting");
    if (turn === "listening_b") { listeningDoneRef.current = true; maybeStartStory(); }
  };

  // Revising sends the memories again as a new, deliberate request.
  const reviseMeals = () => { clearJobs(); setStage("meal_a"); };
  const retryCompose = () => startCompose(texts.meal_a.trim(), texts.meal_b.trim());
  const retryStory = () => { requestIds.current.story = newId("story"); storyStartedRef.current = false; maybeStartStory(); };

  const turn = turnOrder.includes(stage as Turn) ? stage as Turn : null;
  const info = turn ? turnInfo[turn] : null;
  const layer = story.state === "ready" && story.data?.status === "ok" ? story.data : null;
  const ready = !!plate && !!layer;
  const result = ["reveal", "naming", "complete", "finished"].includes(stage) && plate && layer;
  const component = plate?.components.find((item) => item.id === selected) ?? null;
  const live = status?.claude ?? false;

  const speechOn = !!status?.speech?.configured && !typedOnly;
  const [speechNote, setSpeechNote] = useState("");
  const activeSlot = info?.slot ?? null;
  // Capture runs only during the four recorded turns (and the operator's level check on the notice
  // screen). Every other stage, including the warm-up, stops the stream and every track.
  useEffect(() => {
    const command = captureCommand(stage, speechOn);
    if (command === "start" && turn && activeSlot) void capture.startTurn(turn, activeSlot);
    else if (command === "stop") void capture.stopAll();
  }, [speechOn, turn, activeSlot, stage, capture]);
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
    setFinishing(false);
    if (token !== run.current) return;
    if (!enough) { setSpeechNote("Nothing was heard for this turn yet. Resume recording, or type instead."); return; }
    done(key, words);
  };
  const typeInstead = async () => {
    const key = turn;
    setTypedOnly(true); setSpeechNote("");
    setFallback("Typing for the rest of this encounter. The microphone is off.");
    const words = key ? await capture.finishTurn() : "";
    await capture.stopAll();
    if (key && words) setTexts((current) => current[key] ? current : { ...current, [key]: words });
  };

  // Only the public fields leave the page; the server rebuilds the record from an allowlist.
  const savePlate = () => {
    if (!plate || !layer || share === "saving" || share === "saved") return;
    const token = run.current;
    setShare("saving"); setShareError("");
    post<{ plate: SavedPlate }>("/api/live/plates", {
      agreement: "both_seats",
      plate: {
        components: plate.components.map(({ id, label, source_slot }) => ({ id, label, source_slot })),
        shapes: plate.shapes, origins: plate.origins, combination_explanation: plate.combination_explanation,
        traces: layer.traces.map((trace) => trace.wording === "quotation" ? { ...trace, text: "" } : trace), motifs: layer.motifs,
      },
    }).then(({ plate: saved }) => { if (token === run.current) { setSavedId(saved.id); setShare("saved"); } })
      .catch((error: Error) => { if (token === run.current) { setShareError(error.message); setShare("error"); } });
  };

  const loadEarlier = () => {
    const token = run.current;
    setEarlierList({ state: "pending" }); setEarlierIndex(0);
    fetch("/api/live/plates", { cache: "no-store" }).then(async (response) => {
      const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
      if (token !== run.current) return;
      if (!response.ok) setEarlierList({ state: "error", error: json.error ?? "The plates couldn't be loaded." });
      else setEarlierList({ state: "ready", data: json.plates });
    }).catch(() => { if (token === run.current) setEarlierList({ state: "error", error: "The local server couldn't be reached." }); });
  };

  // Table mode: once an encounter is over (or hasn't started), a few quiet minutes return the table to the warm-up.
  // Typing, waiting, the reveal, naming and an unanswered save question never time out.
  const idleEligible = tableMode && (["notice", "finished", "ended", "incomplete"].includes(stage) ||
    (stage === "complete" && (share === "saved" || share === "private")));
  useEffect(() => {
    if (!idleEligible) return;
    let last = Date.now();
    const touch = () => { last = Date.now(); setIdleLeft((left) => left === null ? left : null); };
    const events = ["pointerdown", "keydown", "input", "wheel", "touchstart"] as const;
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }));
    const timer = window.setInterval(() => {
      const left = Math.ceil(idleSeconds - (Date.now() - last) / 1000);
      if (left <= 0) resetRef.current();
      else setIdleLeft(left <= 30 ? left : null);
    }, 1000);
    return () => { window.clearInterval(timer); setIdleLeft(null); events.forEach((name) => window.removeEventListener(name, touch)); };
  }, [idleEligible, idleSeconds]);

  const others = (earlierList.data ?? []).filter((item) => item.id !== savedId);
  const earlierPick = earlierList.state === "ready" && others.length ? others[Math.min(earlierIndex, others.length - 1)] : null;
  const showFictional = earlierList.state === "ready" && !others.length;

  const title = view === "moma" ? "From MoMA's collection" : view === "earlier" ? "Explore earlier plates" :
    info ? info.kind === "meal" ? "What's a meal that reminds you of someone?" : "What's one detail from their story that stayed with you? And why that one?" :
    ({ warmup: "What did you eat today?", notice: "Two memories, then a moment to listen", waiting: ready ? "Your plate is ready" : "Your plate is being made",
      reveal: "Your shared plate", naming: "What would you name it?",
      complete: share === "saved" ? "Your plate is on the table now" : "Your plate is named", finished: share === "saved" ? "Your plate is on the table now" : "Your plate is named",
      incomplete: "This plate needs both voices", ended: "Encounter ended" } as Record<string, string>)[stage];

  const closeNote = () => { setSelected(null); setEarlierNote((note) => note === "closed" ? note : "closed"); };

  return <div className={tableMode ? "encounter live-encounter table-mode" : "encounter live-encounter"} onKeyDown={(event) => {
    if (event.key === "Escape" && (selected || earlierNote !== "closed")) { event.preventDefault(); closeNote(); }
  }}>
    <div className="encounter-status">
      <p>{speechOn ? <CaptureStatus snapshot={speechSnap} /> : <strong>Microphone off · typed mode</strong>}
        <span>{status ? live ? `${speechOn ? "Deepgram turns each spoken turn into text, which goes" : "Typed words go"} to Claude (${status.model}) to compose the plate. Pilot allowance left: $${status.budget.remaining.toFixed(2)} of $${status.budget.limit.toFixed(2)}.${speechOn ? ` Speech allowance left: $${status.speech.budget.remaining.toFixed(2)} of $${status.speech.budget.limit.toFixed(2)}.` : ""}` :
          "Claude isn't connected. Add ANTHROPIC_API_KEY to web/.env.local, save, then reload this page." : "Checking the local server…"}</span></p>
      {!tableMode && <button className="quiet-button" onClick={reset}>Start over</button>}
    </div>
    {tableMode && <NextPair inProgress={!["warmup", "notice", "finished", "ended", "incomplete"].includes(stage) && !(stage === "complete" && share !== "undecided" && share !== "saving")}
      saved={share === "saved"} onConfirm={reset} />}
    {fallback && <p className="speech-fallback" role="alert">{fallback}</p>}
    {idleEligible && idleLeft !== null && <p className="idle-banner" role="status">The table returns to the start in {idleLeft} seconds. Touch anywhere to stay.</p>}

    <header className="encounter-heading">
      <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
      <p className="stage-announcement" role="status">
        {info ? `${info.kind === "meal" ? "Meal memory" : `Listening response to the ${seat(other(info.slot)).toLowerCase()}`} · ${seat(info.slot)}'s turn · ${speechOn ? "spoken" : "typed"}` :
          view === "moma" ? "Works from MoMA's collection whose titles share a food with your plate." :
          view === "earlier" ? showFictional ? "Fictional earlier-pair example. No actual visitor records." :
            earlierList.state === "ready" ? "Earlier pairs at this table, newest first. Each pair chose to leave their plate here." : "" :
          stage === "warmup" ? "Sit side by side. Each answer briefly. This warm-up isn't typed or sent anywhere." :
          result ? "It began with both your stories." : ""}
      </p>
    </header>

    {!result && view === "plate" && <div className="pre-reveal">
      {stage === "warmup" && <>
        <div className="empty-settings" aria-label="Two empty place settings">
          <div><span className="empty-plate" /><span>Left seat · A</span></div>
          <div><span className="empty-plate" /><span>Right seat · B</span></div>
        </div>
        <button className="primary-button" onClick={() => setStage("notice")}>Continue</button>
      </>}

      {stage === "notice" && <>
        {speechOn ? <>
          <p>Next, take turns sharing a meal memory, then tell each other what stayed with you.</p>
          <p>Recording starts when you begin and stops after both listening responses. During each turn, only that person&apos;s microphone is sent to Deepgram, a speech-to-text service, with its model-improvement program turned off. The text is sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. Nothing is saved unless, at the end, you both choose to leave your plate on the table for later pairs.</p>
          <MicSetup capture={capture} snapshot={speechSnap} />
        </> : <>
        <p>Next, take turns typing a meal memory, then tell each other what stayed with you and type that too.</p>
        <p>When you press Done, your typed words are sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. The microphone stays off. Nothing is saved unless, at the end, you both choose to leave your plate on the table for later pairs.</p>
        </>}
        <p>You can pass or end at any point. A missing turn means no plate is made.</p>
        {!live && <p className="config-note" role="note">Live mode needs <code>ANTHROPIC_API_KEY</code> in <code>web/.env.local</code>. The stored sample at <a href="/table">/table</a> works without it.</p>}
        <button className="primary-button" disabled={!live} onClick={() => setStage("meal_a")}>Begin</button>
      </>}

      {turn && info && <>
        <p>{info.kind === "meal" ? "Who were you with? What do you still remember? A smell, a texture, something somebody said." : speechOn ? "Tell your partner directly." : "Say it to your partner first, then type it here."}</p>
        {speechOn ? <SpeechTurn capture={capture} snapshot={speechSnap} seat={info.slot} onResume={() => { setSpeechNote(""); void capture.startTurn(turn, info.slot); }} /> :
        <label className="turn-field">
          <span>{seat(info.slot)} · {info.kind === "meal" ? "your meal memory" : "what stayed with you, and why"}</span>
          <textarea key={turn} value={texts[turn]} rows={6} maxLength={2500} autoFocus
            onChange={(event) => setTexts((current) => ({ ...current, [turn]: event.target.value }))}
            onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) done(turn); }} />
        </label>}
        {speechNote && <p role="status">{speechNote}</p>}
        <div className="action-row">
          {speechOn ? <button className="primary-button" disabled={finishing || speechSnap.state === "starting"} onClick={() => speechDone(turn)}>
            {finishing ? turn === "listening_b" ? "Stopping recording…" : "Finishing…" : "Done"}</button> :
            <button className="primary-button" disabled={texts[turn].trim().length < 3} onClick={() => done(turn)}>Done</button>}
          <button className="secondary-button" onClick={() => { setMissing(turn); setStage("incomplete"); }}>Pass</button>
          {speechOn && <button className="quiet-button" onClick={typeInstead}>Type instead</button>}
        </div>
        {info.kind === "listening" && <p className="supporting-copy job-line">
          {composition.state === "pending" ? "Claude is drawing your plate from both meal memories while you listen to each other." :
            composition.state === "ready" && plate ? "The food illustration is ready. What you say now shapes the words around it, not the food." :
            composition.state === "ready" ? "Claude flagged the meal memories for review. You'll see why after both responses." :
            composition.state === "error" ? `The plate couldn't be made yet: ${composition.error}` : ""}
        </p>}
      </>}

      {stage === "waiting" && <WaitingPanel composition={composition} story={story} ready={ready}
        onReveal={() => setStage("reveal")} onRetryCompose={retryCompose} onRetryStory={retryStory} onRevise={reviseMeals} />}

      {stage === "incomplete" && <>
        <p>{missing?.startsWith("meal") ? "We need a meal detail from each of you to make a shared plate." : "No listening response shared. The words around the plate need both of you."}</p>
        <p>No plate is claimed. Start over to try again.</p>
      </>}
      {stage === "ended" && <p>The encounter has stopped. Nothing was saved. Start over to begin again.</p>}
    </div>}

    {result && plate && layer && view === "plate" && <>
      <div className="table-scene">
        <figure className="plate-figure">
          <LivePlate shapes={plate.shapes} selected={selected} label={`Shared plate drawn by Claude: ${plate.components.map((item) => item.label).join(", ")}`} />
          <figcaption>Drawn by Claude from your two meal memories · an artwork, not a recipe</figcaption>
          <div className="story-layer" aria-label="Listening-driven story layer">
            {layerVisible ? layer.traces.map((trace) => <div className="story-trace" key={trace.id}>
              <p className="trace-words">{trace.wording === "quotation" ? `“${trace.text}”` : trace.text}</p>
              <p>{seat(trace.source_slot)}&apos;s story<br />Noticed by the {seat(trace.listener_slot).toLowerCase()} · {trace.wording}</p>
            </div>) : <p className="layer-off">The listening layer is hidden. The food illustration is unchanged.</p>}
          </div>
          <div className="layer-controls">
            <button className="quiet-button" aria-pressed={layerVisible} onClick={() => setLayerVisible(!layerVisible)}>{layerVisible ? "Hide listening layer" : "Show listening layer"}</button>
            {layerVisible && layer.motifs.map((motif, index) => <span className="motif-caption" key={index}><Motif motif={motif.key} />{motif.reason}</span>)}
          </div>
          <div className="food-details" aria-label="Choose a food detail to explore">
            {plate.components.map((item) => <button className="detail-button" key={item.id} aria-pressed={selected === item.id}
              onClick={() => setSelected(item.id)}>{item.label}</button>)}
          </div>
        </figure>
        <section className="note-area" aria-label="Plate story note">
          {component ? <PersonalNote component={component} plate={plate} layer={layer} headingRef={noteHeadingRef} onClose={closeNote} /> :
            <div className="note-invitation"><h2>Choose a food detail to explore.</h2><p>Its meal memory and the detail the partner noticed will open here, beside the plate.</p></div>}
        </section>
      <div className="result-actions">
        {stage === "reveal" && <button className="primary-button" onClick={() => { setSelected(null); setStage("naming"); }}>Name our plate</button>}
        {stage === "naming" && <><p>Write it together on the paper card. The handwritten name stays on your card.</p>
          <button className="primary-button" onClick={() => { setNamed(true); setStage("complete"); }}>We&apos;ve named our plate</button></>}
        {named && <SharePanel share={share} error={shareError} onAgree={savePlate} onPrivate={() => setShare("private")} />}
        {named && share !== "undecided" && share !== "saving" && <div className="action-row">
          <button className="primary-button" disabled={!status?.moma} onClick={() => { setSelected(null); setView("moma"); }}>Find our plate at MoMA</button>
          <button className="secondary-button" onClick={() => { setView("earlier"); setSelected(null); setEarlierNote("closed"); loadEarlier(); }}>Meet an earlier plate</button>
          {stage === "complete" && <button className="secondary-button" onClick={() => setStage("finished")}>Finish</button>}
        </div>}
        {named && share !== "undecided" && share !== "saving" && !status?.moma && <p className="supporting-copy">MoMA search needs <code>MOMA_API_TOKEN</code> in <code>web/.env.local</code>.</p>}
        {(!named || share === "undecided") && <p className="supporting-copy">{named ? "Naming confirmed. " : ""}This plate lives only on this screen for now. Nothing is saved or published, and no digital title or keepsake link is created.</p>}
      </div>
      </div>
    </>}

    {result && plate && view === "moma" && <MomaShelf
      searches={plate.collection_search_terms.map((term) => ({ term, component_id: plate.components.find((item) => item.label.toLowerCase().includes(term))?.id ?? "" }))}
      components={plate.components.map(({ id, label }) => ({ id, label }))} combination={plate.combination_explanation}
      thumbnail={<LivePlate shapes={plate.shapes} label="Your plate" />} onBack={() => setView("plate")} />}

    {result && plate && view === "earlier" && <>
      {earlierList.state === "pending" && <p className="supporting-copy" role="status">Loading earlier plates…</p>}
      {earlierList.state === "error" && <div className="result-actions"><p role="alert">This table&apos;s earlier plates couldn&apos;t be loaded. {earlierList.error}</p>
        <button className="secondary-button" onClick={loadEarlier}>Try again</button></div>}
      {earlierPick && <EarlierPlate plate={earlierPick} index={Math.min(earlierIndex, others.length - 1)} plates={others}
        note={earlierNote} headingRef={noteHeadingRef} onSelect={(index) => { setEarlierIndex(index); setEarlierNote("closed"); }}
        onNote={setEarlierNote} onClose={closeNote} footer={<BackToPlate plate={plate} onBack={() => { setView("plate"); setEarlierNote("closed"); }} />} />}
      {showFictional && <div className="table-scene">
        <figure className="plate-figure">
          <FoodIllustration earlier />
          <figcaption>Fictional example · authored soup/bread illustration</figcaption>
          <p className="supporting-copy">No pair has left a plate at this table yet, so this fictional plate shows how it works.</p>
          <button className="secondary-button earlier-selector" onClick={() => setEarlierNote("overview")}>Select this earlier plate</button>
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
        <BackToPlate plate={plate} onBack={() => { setView("plate"); setEarlierNote("closed"); }} />
      </div>}
      {!earlierPick && !showFictional && <BackToPlate plate={plate} onBack={() => { setView("plate"); setEarlierNote("closed"); }} />}
    </>}

    {!result && stage !== "ended" && <div className="end-controls">
      {endPending ? <div role="group" aria-label="End encounter confirmation"><p>End this encounter?</p><div className="action-row">
        <button className="secondary-button" onClick={() => setEndPending(false)}>Keep going</button>
        <button className="secondary-button" onClick={() => { run.current += 1; setEndPending(false); setStage("ended"); }}>End encounter</button></div></div> :
        <button className="quiet-button" onClick={() => setEndPending(true)}>End encounter</button>}
    </div>}
  </div>;
}

function WaitingPanel({ composition, story, ready, onReveal, onRetryCompose, onRetryStory, onRevise }: {
  composition: Job<Composition>; story: Job<StoryLayer>; ready: boolean;
  onReveal: () => void; onRetryCompose: () => void; onRetryStory: () => void; onRevise: () => void;
}) {
  const review = composition.data?.status === "needs_review" ? composition.data.review_reason : story.data?.status === "needs_review" ? story.data.review_reason : null;
  return <div className="waiting-panel">
    <ul className="job-list">
      <li><strong>Food illustration</strong> · {composition.state === "pending" ? "Claude is still drawing it." : composition.state === "error" ? "It couldn't be made." :
        composition.data?.status === "needs_review" ? "Held for review." : "Ready."}</li>
      <li><strong>Listening layer</strong> · {story.state === "idle" ? "Starts once the plate is ready." : story.state === "pending" ? "Claude is writing what each of you noticed." :
        story.state === "error" ? "It couldn't be written." : story.data?.status === "needs_review" ? "Held for review." : "Ready."}</li>
    </ul>
    {review && <><p role="alert">Claude flagged this: {review}</p><p>No plate is shown in its place. You can revise the memories (this sends them again) or end.</p>
      <button className="secondary-button" onClick={onRevise}>Revise the meal memories</button></>}
    {composition.state === "error" && <><p role="alert">{composition.error}</p><button className="secondary-button" onClick={onRetryCompose}>Try the plate again</button></>}
    {story.state === "error" && <><p role="alert">{story.error}</p><button className="secondary-button" onClick={onRetryStory}>Try the listening layer again</button></>}
    {ready ? <button className="primary-button" onClick={onReveal}>See our plate</button> :
      !review && composition.state !== "error" && story.state !== "error" && <p className="supporting-copy" role="status">The microphone is off. This usually takes under a minute.</p>}
  </div>;
}

function PersonalNote({ component, plate, layer, headingRef, onClose }: {
  component: Composition["components"][number]; plate: Composition; layer: StoryLayer;
  headingRef: React.RefObject<HTMLHeadingElement | null>; onClose: () => void;
}) {
  const origin = plate.origins.find((item) => item.slot === component.source_slot);
  const listener = other(component.source_slot);
  const trace = layer.traces.find((item) => item.listener_slot === listener);
  return <div className="open-note">
    <div className="note-toolbar"><p>Personal note · typed live</p><button className="quiet-button" onClick={onClose}>Close</button></div>
    <h2 ref={headingRef} tabIndex={-1}>{component.label}</h2>
    <section><h3>From the {seat(component.source_slot).toLowerCase()}&apos;s story</h3>
      {origin?.summary && <p>{origin.summary} <span className="wording-tag">paraphrase</span></p>}
      <p className="typed-words">In their words: “{component.evidence_quote}”</p></section>
    {trace && <section><h3>What the {seat(listener).toLowerCase()} noticed</h3>
      <p>{trace.text} <span className="wording-tag">{trace.wording}</span></p>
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

function SharePanel({ share, error, onAgree, onPrivate }: { share: Share; error: string; onAgree: () => void; onPrivate: () => void }) {
  if (share === "saved") return <p className="share-result" role="status">Saved. Later pairs at this table can open your plate. It&apos;s kept on this computer only; ask a member of staff if you&apos;d like it removed.</p>;
  if (share === "private") return <p className="share-result" role="status">Kept just for you. Nothing was saved, and your plate leaves this screen when the table is cleared.</p>;
  return <section className="share-panel" aria-labelledby="share-heading">
    <h2 id="share-heading">Leave our plate on the table for the next pairs?</h2>
    <p>If you both agree, this computer keeps the drawing, the food names, a short paraphrase of each memory, how they were combined, the paraphrased details you noticed in each other&apos;s stories, the drawings beside them, and the time it was saved.</p>
    <p>It doesn&apos;t keep your typed words, any exact quotes, or anything that names you. The plate stays on this computer. It isn&apos;t published or sent anywhere.</p>
    {share === "error" && <p role="alert">Your plate hasn&apos;t been saved yet. {error}</p>}
    <div className="action-row">
      <button className="primary-button" disabled={share === "saving"} onClick={onAgree}>{share === "saving" ? "Saving your plate…" : share === "error" ? "Try saving again" : "Both of us agree"}</button>
      <button className="secondary-button" disabled={share === "saving"} onClick={onPrivate}>Keep it just for us</button>
    </div>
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
      <button className="secondary-button earlier-selector" aria-pressed={note !== "closed"} onClick={() => onNote("overview")}>Select this earlier plate</button>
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
            return <section key={origin.slot}><h3>Story {origin.slot} · {foods}</h3>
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
