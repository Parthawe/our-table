"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import "./captions.css";
import type { Slot } from "../lib/live-types";
import {
  FADE_AFTER_MS, addLine, captionLabel, due, gather, listenerOf, startBatch, startCaptions,
  type CaptionLang, type CaptionLine, type Captions, type Send,
} from "../lib/captions";

// Live captions both ways (the team's build board, December 3). While one person speaks, each finished
// phrase is translated into the other person's language and shown on a small paper card at that
// person's edge, facing them: the last two lines, fading after a few seconds of silence. The rules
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

export function useLiveCaptions({ langs, topic, translate, speaking }: {
  langs: Record<Slot, CaptionLang>; topic: string; translate: Translate | null; speaking: boolean;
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
  useEffect(() => { langsRef.current = langs; topicRef.current = topic; });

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
      const line = { id: counter.current, speaker: item.speaker, from, to, text: item.text, topic: topicRef.current };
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

  return { lines, faded, trouble, heard, show: useCallback((speaker: Slot, text: string) => {
    counter.current += 1;
    show({ id: counter.current, speaker, from: langsRef.current[speaker], to: langsRef.current[listenerOf(speaker)], text, topic: topicRef.current });
  }, [show]), clear };
}

// The card on one listener's side, at their near edge, facing them.
export function CaptionCard({ lines, faded }: { lines: CaptionLine[]; faded: boolean }) {
  const last = lines.at(-1);
  if (!last) return null;
  return <div className={`caption-card from-${last.speaker.toLowerCase()}${faded ? " is-faded" : ""}`} role="status" aria-live="polite">
    <p className="caption-label">{captionLabel(last.from, last.to)}</p>
    {lines.map((line) => <p key={line.id} className="caption-line" lang={line.to}>{line.text}</p>)}
  </div>;
}
