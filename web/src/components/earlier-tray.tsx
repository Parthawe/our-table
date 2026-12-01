"use client";

import { useEffect, useRef, useState } from "react";
import type { SavedPlate } from "../lib/live-types";
import { LivePlate } from "./live-plate";

// Earlier pairs' dishes on the open part of the table (corner seating, after naming). They rest in
// four or five diagonal lines running from the top-right corner towards the bottom-left, where the
// two placemats meet. Tapping a dish slides it down its line to that corner and enlarges it so both
// people can look at it; several can be chosen at once. Tapping it again sends it back up its line.

const REST = 84; // resting dish size, px
const NEAR = 168; // a chosen dish, px
const MAX_CHOSEN = 4;
const STEP = REST + 18; // spacing between dishes along a line

const foods = (plate: SavedPlate) => plate.components.map((item) => item.label).join(" · ");

export function EarlierTray({ plates }: { plates: SavedPlate[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [chosen, setChosen] = useState<string[]>([]);
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const shown = plates.slice(0, 15);
  const lanes = shown.length > 12 ? 5 : 4;
  const perLane = Math.max(1, Math.ceil(shown.length / lanes));
  const { w, h } = size;
  // The lines run parallel to the diagonal from the top-right corner to the bottom-left one.
  const length = Math.hypot(w, h) || 1;
  const dir = { x: -w / length, y: h / length };
  const across = { x: dir.y, y: -dir.x }; // perpendicular, pointing down-right
  const corner = { x: w - REST / 2, y: REST / 2 };
  const margin = REST / 2;
  // Stack the lines down from the top-right so the last one, after its own drift, still fits.
  const drift = (perLane - 1) * STEP * dir.y;
  const laneGap = Math.max(REST * 0.9, (h - REST - drift) / Math.max(1, lanes - 1) / Math.max(0.3, across.y));

  const toggle = (id: string) => setChosen((current) => current.includes(id) ? current.filter((item) => item !== id) :
    current.length >= MAX_CHOSEN ? [...current.slice(1), id] : [...current, id]);

  const place = (index: number, id: string) => {
    const near = chosen.indexOf(id);
    if (near >= 0) {
      // Chosen dishes gather in a row along the bottom-left, where the two mats meet.
      return { x: 18 + near * (NEAR + 20), y: h - NEAR - 34, size: NEAR };
    }
    const lane = index % lanes, step = Math.floor(index / lanes);
    const offset = lane * laneGap;
    const base = { x: corner.x + across.x * offset, y: corner.y + across.y * offset };
    // Each line begins where it enters the open table, so no dish starts off the top or right edge.
    const enter = Math.max(0, (margin - base.y) / dir.y, (base.x - (w - margin)) / -dir.x);
    const along = enter + step * STEP;
    return { x: base.x + dir.x * along - REST / 2, y: base.y + dir.y * along - REST / 2, size: REST };
  };

  return <section className="earlier-tray" aria-label="Earlier pairs' dishes" ref={box}>
    {!shown.length && <p className="earlier-tray-empty">No earlier pair has left a dish on this table yet.</p>}
    {w > 0 && shown.map((plate, index) => {
      const spot = place(index, plate.id);
      const isChosen = chosen.includes(plate.id);
      return <button key={plate.id} className={`tray-dish${isChosen ? " chosen" : ""}`} aria-pressed={isChosen}
        aria-label={`Earlier pair's dish: ${foods(plate)}. ${isChosen ? "Send it back" : "Bring it closer"}.`}
        style={{ left: Math.round(spot.x), top: Math.round(Math.max(0, spot.y)), width: spot.size }} onClick={() => toggle(plate.id)}>
        <LivePlate shapes={plate.shapes} label="" />
        {isChosen && <span className="tray-caption">{foods(plate)}</span>}
      </button>;
    })}
    {chosen.length > 0 && <button className="quiet-button tray-return" onClick={() => setChosen([])}>Send them all back</button>}
  </section>;
}
