"use client";

import Image from "next/image";
import { useEffect, useReducer, useRef, useState } from "react";
import { MomaShelf } from "./moma-shelf";
import { canBrowse, currentNoteRequest, hasResult, initialState, isTurn, reduceEncounter, visibleTraces } from "../lib/encounter";
import { earlierFood, earlierPlate, ownFood, ownPlate, sampleSearches, seat, turns } from "../lib/sample-data";
import { staticDemo } from "../lib/static-demo";
import momaSnapshot from "../fixtures/public/moma-snapshot.json";
import type { MomaSnapshot } from "../lib/live-types";
import { readSampleNote } from "../lib/notes";
import type { Stage } from "../lib/encounter";

const headings: Partial<Record<Stage, string>> = {
  warmup: "What did you eat today?", notice: "Two memories, then a moment to listen",
  reveal: "Sample shared plate", naming: "What would you name it?",
  complete: "Your sample plate is on the table now", finished: "The sample encounter is complete",
  incomplete: "This sample needs both voices", ended: "Sample encounter ended",
};

// The GitHub Pages copy has no server, so its shelf shows a dated capture (scripts/moma-snapshot.ts).
const snapshot = staticDemo ? momaSnapshot as MomaSnapshot : undefined;

export function FoodIllustration({ earlier = false }: { earlier?: boolean }) {
  const asset = earlier ? earlierFood : ownFood;
  return <Image className="food-art" src={asset.src} alt={asset.alt} width={640} height={640} unoptimized priority />;
}

function PanMotif() {
  return <svg className="pan-motif" viewBox="0 0 100 50" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5">
    <ellipse cx="34" cy="26" rx="25" ry="14" /><path d="M55 20L91 8M56 26L94 14M91 8Q99 7 94 14M11 29Q16 46 38 43Q52 41 57 30" />
  </svg>;
}

export default function SampleEncounter() {
  const [state, dispatch] = useReducer(reduceEncounter, undefined, initialState);
  // MoMA's collection is a separate view; it never changes the sample plate or its note state.
  const [momaRun, setMomaRun] = useState<number | null>(null);
  const momaOpen = momaRun === state.run && canBrowse(state) && state.selection.view === "our_plate";
  const headingRef = useRef<HTMLHeadingElement>(null);
  const noteHeadingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const focusKey = `${state.run}:${state.stage}:${state.selection.view}`;
  const previousStage = useRef(focusKey);
  const previousNote = useRef(false);
  const turn = isTurn(state.stage) ? turns[state.stage] : null;
  const result = hasResult(state);
  const archive = state.selection.view === "archive";
  const request = currentNoteRequest(state);
  const note = request ? readSampleNote(state, request) : null;
  const title = momaOpen ? "From MoMA's collection" : archive ? "Explore earlier plates" : turn ?
    turn.kind === "meal" ? "What's a meal that reminds you of someone?" : "What's one detail from their story that stayed with you? And why that one?" : headings[state.stage]!;

  useEffect(() => {
    if (previousStage.current !== focusKey) headingRef.current?.focus();
    previousStage.current = focusKey;
  }, [focusKey]);
  useEffect(() => {
    if (state.selection.note) noteHeadingRef.current?.focus();
    else if (previousNote.current) {
      if (openerRef.current?.isConnected) openerRef.current.focus();
      else headingRef.current?.focus();
    }
    previousNote.current = !!state.selection.note;
  }, [state.selection.request_revision, state.selection.note]);

  return <div className="encounter" onKeyDown={(event) => {
    if (event.key === "Escape" && state.selection.note) { event.preventDefault(); dispatch({ type: "close_note" }); }
  }}>
    <div className="encounter-status">
      <p><strong>Microphone off</strong><span>Stored sample replay · no capture or generation</span></p>
      <button className="quiet-button" onClick={() => dispatch({ type: "reset" })}>Reset sample</button>
    </div>
    <header className="encounter-heading">
      <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
      <p className="stage-announcement" role="status">
        {turn ? `${turn.kind === "meal" ? "Meal memory" : "Listening response"} · ${seat(turn.slot)}'s turn · sample paraphrase` :
          momaOpen ? "Real works from MoMA's collection whose titles share a food with this sample plate." :
          archive ? "Fictional earlier-pair example. No actual visitor records." :
          state.stage === "warmup" ? "Sit side by side. Each answer briefly. This warm-up is unrecorded." :
          result ? "It began with both sample stories. No audio was captured." : "Sample content only. Nothing is saved or published."}
      </p>
    </header>

    {!result && <div className="pre-reveal">
      {state.stage === "warmup" && <>
        <div className="empty-settings" aria-label="Two empty place settings">
          <div><span className="empty-plate" /><span>Left seat · A</span></div>
          <div><span className="empty-plate" /><span>Right seat · B</span></div>
        </div>
        <button className="primary-button" onClick={() => dispatch({ type: "continue", expected: "warmup" })}>Continue</button>
      </>}
      {state.stage === "notice" && <>
        <p>Next, take turns sharing a meal memory, then tell each other what stayed with you.</p>
        <p>This replay uses stored paraphrases from the supplied fish/Maggi planning summaries. It plays through two meal memories and two listening responses. The microphone stays off.</p>
        <p>You can pass or end the sample. A missing turn leaves the example incomplete.</p>
        <button className="primary-button" onClick={() => dispatch({ type: "continue", expected: "notice" })}>Begin sample</button>
      </>}
      {turn && <>
        <p>{turn.kind === "meal" ? "Who were you with? What do you still remember? A smell, a texture, something somebody said." : "Tell your partner."}</p>
        <div className="sample-turn" aria-live="polite">
          {state.shown ? <><p className="turn-label">Sample turn · paraphrase</p><p className="turn-text">{turn.text}</p></> : <p>The stored example appears when you choose Show sample turn.</p>}
        </div>
        <div className="action-row">
          {!state.shown ? <button className="primary-button" onClick={() => isTurn(state.stage) && dispatch({ type: "show", expected: state.stage })}>Show sample turn</button> :
            <button className="primary-button" onClick={() => isTurn(state.stage) && dispatch({ type: "done", expected: state.stage })}>Done with sample turn</button>}
          <button className="secondary-button" onClick={() => isTurn(state.stage) && dispatch({ type: "pass", expected: state.stage })}>Pass</button>
        </div>
        {turn.kind === "listening" && <p className="supporting-copy">Both meal examples are complete. One authored food illustration is fixed for this replay; these responses select its separate story traces.</p>}
      </>}
      {state.stage === "incomplete" && <>
        <p>{state.missingTurn?.startsWith("meal") ? "We need a meal detail from each of you to make a shared plate." : "No listening response shared. This example needs both listening responses before reveal."}</p>
        <p>No finished plate is claimed. Reset the sample to replay all four stored turns, or end here.</p>
      </>}
      {state.stage === "ended" && <p>The replay has stopped. No audio was captured, and nothing was saved. Reset the sample to start again.</p>}
    </div>}

    {result && momaOpen && <MomaShelf searches={sampleSearches} components={ownPlate.food_details.map(({ id, label }) => ({ id, label }))}
      combination={ownPlate.combination_explanation} snapshot={snapshot} thumbnail={<FoodIllustration />} onBack={() => setMomaRun(null)} />}

    {result && !momaOpen && <>
      <div className="table-scene">
        <figure className="plate-figure" data-contribution={archive ? earlierPlate.id : state.selection.active_contribution_id}>
          <FoodIllustration earlier={archive} />
          <figcaption>{archive ? "Fictional example · authored soup/bread illustration" : "Authored sample illustration · fish, vegetable Maggi, coconut–tomato sauce"}</figcaption>
          {!archive && <>
            <div className="story-layer" data-story-revision={state.storyRevision} aria-label="Listening-driven story layer">
              {state.storyVisible ? visibleTraces(state).map((trace) => <div className="story-trace" key={trace.id}>
                <p className="trace-words">{trace.text}</p>
                <p>{seat(trace.source_slot)}&apos;s story<br />Noticed by the {seat(trace.listener_slot).toLowerCase()}</p>
              </div>) : <p className="layer-off">The listening layer is hidden. The food illustration is unchanged.</p>}
            </div>
            <div className="layer-controls">
              <button className="quiet-button" aria-pressed={state.storyVisible} onClick={() => dispatch({ type: "toggle_layer" })}>{state.storyVisible ? "Hide listening layer" : "Show listening layer"}</button>
              {state.storyVisible && <span className="motif-caption"><PanMotif />Authored cooking association</span>}
            </div>
            <div className="food-details" aria-label="Choose a food detail to explore">
              {ownPlate.food_details.map((detail) => <button className="detail-button" key={detail.id}
                aria-pressed={state.selection.note?.view === "personal" && state.selection.note.component_id === detail.id}
                onClick={(event) => { openerRef.current = event.currentTarget; dispatch({ type: "detail", id: detail.id }); }}>{detail.label}</button>)}
            </div>
          </>}
          {archive && <button className="secondary-button earlier-selector" onClick={(event) => { openerRef.current = event.currentTarget; dispatch({ type: "select_earlier" }); }}>Select this earlier plate</button>}
        </figure>
        <section className="note-area" aria-label="Plate story note">
          {note ? <div className="open-note">
            <div className="note-toolbar"><p>{note.label}</p><button className="quiet-button" onClick={() => dispatch({ type: "close_note" })}>Close</button></div>
            <h2 ref={noteHeadingRef} tabIndex={-1}>{note.title}</h2>
            {note.sections.map((section) => <section key={section.title}><h3>{section.title}</h3><p>{section.text}</p></section>)}
            <p className="note-interpretation">Interpretation: {note.explanation}</p>
            {state.selection.note?.view === "personal" && <p className="supporting-copy">Food history isn&apos;t available for this detail.</p>}
            {state.selection.note?.view === "archive_overview" && <button className="secondary-button" onClick={() => dispatch({ type: "origins" })}>Meet the two stories</button>}
            {state.selection.note?.view === "archive_origins" && <button className="secondary-button" onClick={() => dispatch({ type: "overview" })}>Plate overview</button>}
          </div> : <div className="note-invitation"><h2>{archive ? "Choose a plate to discover its stories." : "Choose a food detail to explore."}</h2><p>{archive ? "This replay includes one fictional earlier plate. Select it to open an overview here." : "Its meal memory and the detail their partner noticed will open here, beside the plate."}</p></div>}
        </section>
      </div>
      <div className="result-actions">
        {archive ? <>
          <div className="own-return"><span className="return-thumbnail"><FoodIllustration /></span><button className="primary-button" onClick={() => dispatch({ type: "return" })}>Back to our plate</button></div>
          <p>One fictional earlier plate in this sample. Your own sample remains in this tab.</p>
        </> : <>
          {state.stage === "reveal" && <button className="primary-button" onClick={() => dispatch({ type: "name" })}>Name our plate</button>}
          {state.stage === "naming" && <><p>Write it together on the paper card. The handwritten name stays on your card.</p><button className="primary-button" onClick={() => dispatch({ type: "named" })}>We&apos;ve named our plate</button></>}
          {canBrowse(state) && <div className="action-row"><button className="primary-button" onClick={() => dispatch({ type: "browse" })}>Explore an earlier plate</button><button className="secondary-button" onClick={() => setMomaRun(state.run)}>Find this plate at MoMA</button>{state.stage !== "finished" && <button className="secondary-button" onClick={() => dispatch({ type: "finish" })}>Finish sample</button>}</div>}
          <p className="supporting-copy">{state.named ? "Naming confirmed for this replay. " : ""}This example stays in memory in this tab until you reload or reset. Nothing is saved or published; no digital title or keepsake link is created.</p>
        </>}
      </div>
    </>}

    {!result && state.stage !== "ended" && <div className="end-controls">
      {state.endPending ? <div role="group" aria-label="End sample confirmation"><p>End this sample encounter?</p><div className="action-row"><button className="secondary-button" onClick={() => dispatch({ type: "cancel_end" })}>Keep going</button><button className="secondary-button" onClick={() => dispatch({ type: "end" })}>End encounter</button></div></div> :
        <button className="quiet-button" onClick={() => dispatch({ type: "ask_end" })}>End sample</button>}
    </div>}
  </div>;
}
