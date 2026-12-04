"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { speakCaption } from "./spoken-caption";
import "./captions.css";
import type { Slot } from "../lib/live-types";
import {
  FADE_AFTER_MS, addLine, captionLabel, captionWords, due, gather, listenerOf, startBatch, startCaptions,
  type CaptionLang, type CaptionLine, type Captions, type Send,
} from "../lib/captions";

// Live captions both ways (the team's build board, December 3). While one person speaks, each finished
// phrase is translated into the other person's language and shown on a small paper card at that
// person's edge, facing them, one caption at a time, fading after a few seconds of silence. The rules
// (batching, order, labels) are in lib/captions.ts.

export type Translate = (text: string, from: CaptionLang, to: CaptionLang) => Promise<string>;

const newId = () => `caption-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// One phrase through the local server (Claude Haiku). Nothing is stored.
export const translateLive: Translate = async (text, from, to) => {
  const response = await fetch("/api/live/translate", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ requestId: newId(), text, from, to }),
  }).catch(() => { throw new Error("the local server couldn't be reached."); });
  const json = await response.json().catch(() => ({ error: "the local server sent an unreadable answer." }));
  if (!response.ok) throw Object.assign(new Error(json.error ?? "the request failed."), { status: response.status });
  return typeof json.text === "string" ? json.text : "";
};

// Refusals that won't change during this pair's visit (no key, the spending or visitor limit, the
// passcode): the table stops asking rather than paying for refusals one phrase at a time.
const LASTING = new Set([401, 402, 403, 429, 503]);

// kindOf: whether a phrase from this speaker is a question back at Q2 (lib/ask-back.ts), read when the
// phrase is sent for translation.
export function useLiveCaptions({ langs, topic, translate, speaking, kindOf }: {
  langs: Record<Slot, CaptionLang>; topic: string; translate: Translate | null; speaking: boolean; kindOf?: (speaker: Slot) => "ask" | undefined;
}) {
  const [lines, setLines] = useState<Captions>(startCaptions);
  const [faded, setFaded] = useState(true);
  const [lastAt, setLastAt] = useState(0);
  const [trouble, setTrouble] = useState("");
  const run = useRef(0); // bumps on clear, so a late translation from the pair before is dropped
  const counter = useRef(0);
  const batch = useRef(startBatch());
  const stopped = useRef(false);
  const fadedRef = useRef(faded);
  useEffect(() => { fadedRef.current = faded; }, [faded]);
  const langsRef = useRef(langs);
  const topicRef = useRef(topic);
  const kindRef = useRef(kindOf);
  useEffect(() => { langsRef.current = langs; topicRef.current = topic; kindRef.current = kindOf; });

  const show = useCallback((line: CaptionLine) => {
    // After a fade the card starts again from this line.
    setLines((current) => addLine(fadedRef.current ? startCaptions() : current, line));
    fadedRef.current = false;
    setFaded(false);
    setLastAt(Date.now());
  }, []);

  const send = useCallback((items: Send[]) => {
    const token = run.current;
    for (const item of items) {
      const from = langsRef.current[item.speaker], to = langsRef.current[listenerOf(item.speaker)];
      counter.current += 1;
      const kind = kindRef.current?.(item.speaker);
      const line: CaptionLine = { id: counter.current, speaker: item.speaker, from, to, text: item.text, topic: topicRef.current, ...(kind ? { kind } : {}) };
      // The same language on both sides: the words as spoken, with no call.
      if (from === to) { show(line); continue; }
      if (!translate || stopped.current) continue;
      translate(item.text, from, to)
        .then((text) => { if (token === run.current && text.trim()) { show({ ...line, text: text.trim() }); setTrouble(""); } })
        .catch((error: Error & { status?: number }) => {
          if (token !== run.current) return;
          if (error.status && LASTING.has(error.status)) stopped.current = true;
          setTrouble(`Captions didn't arrive: ${error.message}`);
        });
    }
  }, [show, translate]);

  // A finished phrase from the person speaking.
  const heard = useCallback((speaker: Slot, text: string) => {
    const step = gather(batch.current, speaker, text, Date.now());
    batch.current = step.batch;
    send(step.send);
  }, [send]);

  // A short phrase left waiting for more goes on its own after a moment.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const step = due(batch.current, Date.now());
      if (!step.send.length) return;
      batch.current = step.batch;
      send(step.send);
    }, 500);
    return () => window.clearInterval(timer);
  }, [send]);

  // The card fades after a few seconds with nobody talking, and is cleared once it has faded, so
  // the next words start a fresh card on both sides.
  useEffect(() => {
    if (speaking || !lastAt) return;
    let cleared = 0;
    const timer = window.setTimeout(() => {
      fadedRef.current = true;
      setFaded(true);
      cleared = window.setTimeout(() => { if (fadedRef.current) setLines(startCaptions()); }, 800);
    }, FADE_AFTER_MS);
    return () => { window.clearTimeout(timer); window.clearTimeout(cleared); };
  }, [speaking, lastAt]);

  const clear = useCallback(() => {
    run.current += 1;
    batch.current = startBatch();
    stopped.current = false;
    fadedRef.current = true;
    setLines(startCaptions()); setFaded(true); setLastAt(0); setTrouble("");
  }, []);

  // A line already in the listener's language (the replay): who names the speaker on the label.
  return { lines, faded, trouble, heard, lastAt, show: useCallback((speaker: Slot, text: string, extra?: { who?: string; kind?: "ask" }) => {
    counter.current += 1;
    show({ id: counter.current, speaker, from: langsRef.current[speaker], to: langsRef.current[listenerOf(speaker)], text, topic: topicRef.current, ...extra });
  }, [show]), clear };
}

// The card on one listener's side, at their near edge, facing them (build board §1.4): one card at a
// time, a new caption crossfading over the last in 200 ms. Each caption is read aloud in the listener's
// language, and the word the voice has reached is tinted in the listener's seat colour (45%), the
// words already said lighter (22%), the rest plain; nothing stays tinted once the voice stops.
export function CaptionCard({ lines, faded }: { lines: CaptionLine[]; faded: boolean }) {
  const last = lines.at(-1);
  const before = lines.length > 1 ? lines.at(-2) : undefined;
  if (!last) return null;
  return <div className={`caption-slot${faded ? " is-faded" : ""}`} role="status" aria-live="polite">
    {before && <CaptionPaper key={before.id} line={before} leaving />}
    <CaptionPaper key={last.id} line={last} />
  </div>;
}

function CaptionPaper({ line, leaving = false }: { line: CaptionLine; leaving?: boolean }) {
  const words = useMemo(() => captionWords(line.text), [line.text]);
  const [said, setSaid] = useState(-1);
  useEffect(() => {
    if (leaving) return;
    return speakCaption(line.text, line.to, words, setSaid);
  }, [leaving, line.text, line.to, words]);
  const at = leaving ? -1 : said;
  const listener = listenerOf(line.speaker).toLowerCase();
  return <div className={`cap for-${listener}${line.kind === "ask" ? " is-ask" : ""}${leaving ? " is-leaving" : ""}`} aria-hidden={leaving || undefined}>
    <p className="cap-label">{captionLabel(line.from, line.to, line.who)}</p>
    <p className="cap-text" lang={line.to}>
      {words.map((word, i) => <Fragment key={word.start}>
        {i > 0 && " "}
        <span className={`cap-word${at >= 0 && i === at ? " is-now" : at >= 0 && i < at ? " is-said" : ""}`}>{word.text}</span>
      </Fragment>)}
    </p>
  </div>;
}
