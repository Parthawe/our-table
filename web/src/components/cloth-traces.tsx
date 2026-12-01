"use client";

import { useEffect, useId, useState } from "react";
import type { SavedPlate } from "../lib/live-types";
import { stitchedMotifPaths } from "./motif-paths";

// The tablecloth as the day's collective map. Every pair that chose to leave their plate on the
// table adds its small drawn objects (the motifs from what each listener noticed, two to three per
// pair, never words) to the cloth, so later pairs sit down among earlier pairs' traces. Positions
// come from each plate's id, so the cloth looks the same on every reload. Only plates both seats
// agreed to save are listed; a hosted copy lists none.

const paint: Record<"A" | "B", string> = { A: "#3d5a9e", B: "#b0683f" };
const MAX_PAIRS = 40;
const PER_PAIR = 4;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}

type Trace = { key: string; motif: keyof typeof stitchedMotifPaths; slot: "A" | "B"; x: number; y: number; turn: number; size: number; age: number };

function placeTraces(plates: SavedPlate[]): Trace[] {
  return plates.slice(0, MAX_PAIRS).flatMap((plate, age) => plate.motifs.slice(0, PER_PAIR).map((motif, i) => {
    const seed = `${plate.id}:${i}`;
    // Spread over the cloth, leaving a calm margin round the edges.
    return { key: seed, motif: motif.key, slot: motif.source_slot, x: 4 + hash(`${seed}x`) * 92, y: 4 + hash(`${seed}y`) * 92, turn: hash(`${seed}r`) * 70 - 35, size: 84 + hash(`${seed}s`) * 40, age };
  }));
}

export function ClothTraces({ version }: { version: string }) {
  const [plates, setPlates] = useState<SavedPlate[]>([]);
  const id = useId().replace(/:/g, "");
  useEffect(() => {
    let live = true;
    fetch("/api/live/plates", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : { plates: [] })
      .then((json: { plates?: SavedPlate[] }) => { if (live) setPlates(json.plates ?? []); })
      .catch(() => undefined);
    return () => { live = false; };
  }, [version]);
  const traces = placeTraces(plates);
  if (!traces.length) return null;
  return <div className="cloth-traces" aria-hidden="true">
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <filter id={`${id}-marker`} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="1" seed="5" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
    {traces.map((trace) => <svg key={trace.key} className="cloth-trace" viewBox="0 0 100 100"
      style={{ left: `${trace.x}%`, top: `${trace.y}%`, width: trace.size, height: trace.size, transform: `translate(-50%, -50%) rotate(${trace.turn}deg)`, opacity: Math.max(0.35, 0.75 - trace.age * 0.012) }}
      fill="none" stroke={paint[trace.slot]} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}-marker)`}>
      {stitchedMotifPaths[trace.motif].map((d, index) => <path key={index} d={d} />)}
    </svg>)}
  </div>;
}
