"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LivePlate, Motif } from "./live-plate";
import { MomaShelf } from "./moma-shelf";
import { FoodIllustration } from "./sample-encounter";
import { earlierPlate } from "../lib/sample-data";
import type { Composition, LiveStatus, Slot, StoryLayer } from "../lib/live-types";

type Turn = "meal_a" | "meal_b" | "listening_a" | "listening_b";
type Stage = "warmup" | "notice" | Turn | "waiting" | "reveal" | "naming" | "complete" | "finished" | "incomplete" | "ended";
type View = "plate" | "moma" | "earlier";
type Job<T> = { state: "idle" | "pending" | "ready" | "error"; data?: T; error?: string };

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

export default function LiveEncounter() {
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
  };

  const done = (turn: Turn) => {
    if (stage !== turn || texts[turn].trim().length < 3) return;
    const index = turnOrder.indexOf(turn);
    textsRef.current = texts;
    if (turn === "meal_b") startCompose(texts.meal_a.trim(), texts.meal_b.trim());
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

  const title = view === "moma" ? "From MoMA's collection" : view === "earlier" ? "Explore earlier plates" :
    info ? info.kind === "meal" ? "What's a meal that reminds you of someone?" : "What's one detail from their story that stayed with you? And why that one?" :
    ({ warmup: "What did you eat today?", notice: "Two memories, then a moment to listen", waiting: ready ? "Your plate is ready" : "Your plate is being made",
      reveal: "Your shared plate", naming: "What would you name it?", complete: "Your plate is on the table now", finished: "Your plate is on the table now",
      incomplete: "This plate needs both voices", ended: "Encounter ended" } as Record<string, string>)[stage];

  const closeNote = () => { setSelected(null); setEarlierNote((note) => note === "closed" ? note : "closed"); };

  return <div className="encounter live-encounter" onKeyDown={(event) => {
    if (event.key === "Escape" && (selected || earlierNote !== "closed")) { event.preventDefault(); closeNote(); }
  }}>
    <div className="encounter-status">
      <p><strong>Microphone off · typed mode</strong>
        <span>{status ? live ? `Typed words go to Claude (${status.model}) to compose the plate. Pilot allowance left: $${status.budget.remaining.toFixed(2)} of $${status.budget.limit.toFixed(2)}.` :
          "Claude isn't connected. Add ANTHROPIC_API_KEY to web/.env.local, save, then reload this page." : "Checking the local server…"}</span></p>
      <button className="quiet-button" onClick={reset}>Start over</button>
    </div>

    <header className="encounter-heading">
      <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
      <p className="stage-announcement" role="status">
        {info ? `${info.kind === "meal" ? "Meal memory" : `Listening response to the ${seat(other(info.slot)).toLowerCase()}`} · ${seat(info.slot)}'s turn · typed` :
          view === "moma" ? "Works from MoMA's collection whose titles share a food with your plate." :
          view === "earlier" ? "Fictional earlier-pair example. No actual visitor records." :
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
        <p>Next, take turns typing a meal memory, then tell each other what stayed with you and type that too.</p>
        <p>When you press Done, your typed words are sent to Claude, Anthropic&apos;s AI model, to compose one shared plate and the notes around it. The microphone stays off. Nothing is saved: reloading or starting over clears it.</p>
        <p>You can pass or end at any point. A missing turn means no plate is made.</p>
        {!live && <p className="config-note" role="note">Live mode needs <code>ANTHROPIC_API_KEY</code> in <code>web/.env.local</code>. The stored sample at <a href="/table">/table</a> works without it.</p>}
        <button className="primary-button" disabled={!live} onClick={() => setStage("meal_a")}>Begin</button>
      </>}

      {turn && info && <>
        <p>{info.kind === "meal" ? "Who were you with? What do you still remember? A smell, a texture, something somebody said." : "Say it to your partner first, then type it here."}</p>
        <label className="turn-field">
          <span>{seat(info.slot)} · {info.kind === "meal" ? "your meal memory" : "what stayed with you, and why"}</span>
          <textarea key={turn} value={texts[turn]} rows={6} maxLength={2500} autoFocus
            onChange={(event) => setTexts((current) => ({ ...current, [turn]: event.target.value }))}
            onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) done(turn); }} />
        </label>
        <div className="action-row">
          <button className="primary-button" disabled={texts[turn].trim().length < 3} onClick={() => done(turn)}>Done</button>
          <button className="secondary-button" onClick={() => { setMissing(turn); setStage("incomplete"); }}>Pass</button>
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
      </div>
      <div className="result-actions">
        {stage === "reveal" && <button className="primary-button" onClick={() => { setSelected(null); setStage("naming"); }}>Name our plate</button>}
        {stage === "naming" && <><p>Write it together on the paper card. The handwritten name stays on your card.</p>
          <button className="primary-button" onClick={() => { setNamed(true); setStage("complete"); }}>We&apos;ve named our plate</button></>}
        {named && <div className="action-row">
          <button className="primary-button" disabled={!status?.moma} onClick={() => { setSelected(null); setView("moma"); }}>Find our plate at MoMA</button>
          <button className="secondary-button" onClick={() => { setView("earlier"); setSelected(null); }}>Meet an earlier plate</button>
          {stage === "complete" && <button className="secondary-button" onClick={() => setStage("finished")}>Finish</button>}
        </div>}
        {named && !status?.moma && <p className="supporting-copy">MoMA search needs <code>MOMA_API_TOKEN</code> in <code>web/.env.local</code>.</p>}
        <p className="supporting-copy">{named ? "Naming confirmed. " : ""}This plate lives only in this tab. Nothing is saved or published, and no digital title or keepsake link is created.</p>
      </div>
    </>}

    {result && plate && view === "moma" && <MomaShelf
      searches={plate.collection_search_terms.map((term) => ({ term, component_id: plate.components.find((item) => item.label.toLowerCase().includes(term))?.id ?? "" }))}
      components={plate.components.map(({ id, label }) => ({ id, label }))} combination={plate.combination_explanation}
      thumbnail={<LivePlate shapes={plate.shapes} label="Your plate" />} onBack={() => setView("plate")} />}

    {result && plate && view === "earlier" && <>
      <div className="table-scene">
        <figure className="plate-figure">
          <FoodIllustration earlier />
          <figcaption>Fictional example · authored soup/bread illustration</figcaption>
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
      </div>
      <BackToPlate plate={plate} onBack={() => { setView("plate"); setEarlierNote("closed"); }} />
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
