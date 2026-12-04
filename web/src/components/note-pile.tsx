"use client";

import { useRef, useState } from "react";
import { useNoteFit } from "./note-fit";
import type { Slot } from "../lib/live-types";
import { NOTES, noteIndex, type Note } from "../lib/facing-flow";
import { arrowArt, noteArt } from "./facing-setting";

// A seat's pile of post-it notes, each one Alfonssette's drawing for that question. The top note is the
// current question; the person slides it off to the right with a finger (or taps it) when they're ready. The notes
// still to come lie under it, a little askew, so the pile thins as the meal goes on. After a slide, the
// next note waits dimmed until the other person has slid theirs.
//
// Drags are measured in the seat's own frame: each half of the table is turned to face its person
// (180° for seat A when the seats are top and bottom, ±90° when they sit left and right), so a
// movement on the screen is turned back by that angle before it moves the note.

const THROW = 70; // px (scaled by --u) a note must travel, or a quick flick, to count as a slide
const FLICK = 0.4; // px per ms
const TAP = 12; // px: a movement of more than this is a drag, never a tap (§1.8)

// Build board v44 §1.5: the pile is laid by hand, each note turned up to 6° either way and set 3 px off
// the one above it. The turn looks random but is fixed per seat and note, so it stays the same on every
// render (and on the server's).
const tilt = (slot: Slot, key: string) => {
  const seed = [...`${slot}${key}`].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 9973, 17);
  return Math.round(((seed % 1201) / 100 - 6) * 10) / 10;
};
const offset = (slot: Slot, key: string, depth: number) => {
  const seed = [...`${key}${slot}`].reduce((sum, ch) => (sum * 17 + ch.charCodeAt(0)) % 9973, 5);
  return `calc(${seed % 2 ? 3 * depth : -3 * depth} * var(--u)) calc(${3 * depth} * var(--u))`;
};

// Each paper carries its own writing colour (--ink), chosen to pass WCAG AA on it.
const ink = (slot: Slot, note: Note) => ({ "--ink": noteArt(slot, note.key).ink } as React.CSSProperties);
// The drawing itself, at its own proportions (never a stretched background).
const Paper = ({ slot, note }: { slot: Slot; note: Note }) =>
  // eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawn note, at its natural size
  <img className="note-paper" src={noteArt(slot, note.key).src} alt="" draggable={false} />;

export function NotePile({ slot, note, next, pile = true, slid, waiting, canSlide, onSlide, flyTo, angle }: {
  slot: Slot;
  note: Note | null;
  next: Note | null; // shown dimmed under a slid note
  pile?: boolean; // show the notes still to come under this one (not for the notes waiting at the edge)
  slid: boolean;
  waiting: boolean; // this seat has slid and waits for the other
  canSlide: boolean;
  onSlide: (slot: Slot) => void;
  flyTo?: [number, number]; // where a slid note goes, in the seat's frame (the replay picks a direction)
  angle?: number; // how far this seat's half is turned on screen, in degrees (default: 180 for A, 0 for B)
}) {
  // The notes under this one, up to the naming note, the deepest first. Two show; a thick pile hides the rest.
  const at = note ? noteIndex(note.key) : -1;
  const under = pile && at >= 0 ? NOTES.slice(at + 1, noteIndex("q5") + 1).slice(slid ? 1 : 0, (slid ? 1 : 0) + 2).reverse() : [];
  return <div className={`note-pile${waiting ? " is-waiting" : ""}`}>
    {/* The notes under the top one: as wide as it (--pile-fit), each turned and set a little off. */}
    {under.map((item, i) =>
      // eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawn notes, at their natural proportions
      <img key={item.key} className="note-under" src={noteArt(slot, item.key).src} alt="" aria-hidden="true" draggable={false}
        style={{ rotate: `${tilt(slot, item.key)}deg`, translate: offset(slot, item.key, under.length - i + (slid ? 1 : 0)) }} />)}
    {next && slid && <NextNote slot={slot} note={next} />}
    {/* Keyed by note, so each new note starts in place. */}
    {note && <TopNote key={note.key} slot={slot} note={note} slid={slid} canSlide={canSlide} onSlide={onSlide} flyTo={flyTo} angle={angle ?? (slot === "A" ? 180 : 0)} />}
  </div>;
}

// The next note, dimmed under one that was just slid, until the other person slides theirs.
function NextNote({ slot, note }: { slot: Slot; note: Note }) {
  const ref = useRef<HTMLDivElement>(null);
  useNoteFit(ref, note.text);
  return <div ref={ref} className="post-it is-next" aria-hidden="true" style={{ ...ink(slot, note), rotate: `${tilt(slot, note.key)}deg`, translate: offset(slot, note.key, 1) }}>
    <Paper slot={slot} note={note} /><div className="note-words"><p>{note.text}</p></div>
  </div>;
}

function TopNote({ slot, note, slid, canSlide, onSlide, flyTo, angle }: {
  slot: Slot; note: Note; slid: boolean; canSlide: boolean; onSlide: (slot: Slot) => void; flyTo?: [number, number]; angle: number;
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [thrown, setThrown] = useState<[number, number] | null>(null);
  const [nudge, setNudge] = useState(0);
  const [holding, setHolding] = useState(false);
  const pointer = useRef<{ id: number; x: number; y: number; t: number; scale: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  // The note grows until its words fit; the notes under it in the pile take the same width.
  useNoteFit(ref, note.text, true);
  const turned = tilt(slot, note.key);
  // A slide that came from elsewhere (the replay, or the hidden key) still throws the note.
  // A passed note goes off to the right, the way its arrow points.
  const away = slid ? thrown ?? flyTo ?? [900, 0] : null;

  // A screen movement in this seat's frame: turned back by the half's angle, divided by its scale.
  // The half is turned clockwise by `angle`, so the note's own right (+x) shows on screen as
  // (cos, sin): right at 0°, down at 90°, left at 180°, up at -90°. Turning back undoes that.
  const turn = (angle * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn);
  const toFrame = (sx: number, sy: number, scale: number) => [(sx * cos + sy * sin) / scale, (-sx * sin + sy * cos) / scale];
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (slid) return;
    // The on-screen size over the drawn size, read from the seat's half: it is turned only by quarter
    // turns, so its box keeps its area (the note itself is tilted a few degrees, which would not).
    const frame = event.currentTarget.closest<HTMLElement>(".facing-half") ?? event.currentTarget;
    const box = frame.getBoundingClientRect();
    const scale = Math.sqrt((box.width * box.height) / Math.max(1, frame.offsetWidth * frame.offsetHeight)) || 1;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, scale };
    setHolding(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    const [dx, dy] = toFrame(event.clientX - p.x, event.clientY - p.y, p.scale);
    // A note that can't go yet only gives a little, then springs back.
    setDrag(canSlide ? { x: dx, y: dy } : { x: dx * 0.15, y: dy * 0.15 });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    pointer.current = null;
    setHolding(false);
    const [dx, dy] = toFrame(event.clientX - p.x, event.clientY - p.y, p.scale);
    const distance = Math.hypot(dx, dy), speed = distance / Math.max(1, event.timeStamp - p.t);
    setDrag(null);
    // A tap passes the note on too (people at a touchscreen often tap rather than drag): it goes off
    // to the right, the way its arrow points. A note that can't go yet gives a wiggle.
    if (distance <= TAP) {
      if (!canSlide) { setNudge((n) => n + 1); return; }
      setThrown([900, 0]);
      onSlide(slot);
      return;
    }
    if (!canSlide) { setNudge((n) => n + 1); return; }
    // Only a slide that goes mostly rightward passes the note; any other direction springs back.
    const rightward = dx > 0 && dx > 1.5 * Math.abs(dy);
    if (rightward && (distance > THROW || (distance > 30 && speed > FLICK))) {
      const k = 900 / Math.max(1, distance);
      setThrown([dx * k, dy * k]);
      onSlide(slot);
    }
  };

  // The first note teaches the gesture: a drawn finger presses it, holds, and slides it a little to
  // the right, again and again, until this person touches it themselves. It is drawn inside the note,
  // so it turns with the seat and "right" is always the reader's right.
  const hint = note.key === "intro" && canSlide && !slid && !holding;
  return <div ref={ref} role="button" tabIndex={0}
    aria-label={canSlide ? `${note.text} Swipe it to the right or tap it when you're ready.` : note.text}
    className={`post-it${note.key === "intro" ? " is-intro" : ""}${hint ? " is-demo" : ""}${drag ? " is-dragging" : ""}${away ? " is-gone" : ""}${nudge ? ` nudge-${nudge % 2}` : ""}`}
    style={{ ...ink(slot, note), "--tilt": `${turned}deg`, rotate: `${turned}deg`, ...(away ? { translate: `${away[0]}px ${away[1]}px`, rotate: `${away[0] > 0 ? 14 : -14}deg` } : drag ? { translate: `${drag.x}px ${drag.y}px`, rotate: `${turned + drag.x / 30}deg` } : {}) } as React.CSSProperties}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { pointer.current = null; setHolding(false); setDrag(null); }}
    onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && canSlide && !slid) { event.preventDefault(); onSlide(slot); } }}>
    <Paper slot={slot} note={note} />
    {/* The words sit inside 70 % of the note's width (§1.5); the note grows until they fit. */}
    <div className="note-words"><p>{note.text}</p></div>
    {/* Alfonssette's arrow, outside the note at its bottom-right, pointing right: tap it (or the note) or
        swipe right to pass the note on. Its tap area is at least 64 px (§1.8). */}
    {/* eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawn arrow */}
    {canSlide && <span className="note-arrow"><img src={arrowArt(slot)} alt="" draggable={false} /></span>}
    {hint && <SwipeHint />}
  </div>;
}

// A fingertip pressing the note, drawn in the table's warm ink. The fingertip is at (22, 6).
function SwipeHint() {
  return <span className="swipe-hint" aria-hidden="true">
    <svg viewBox="0 0 64 84" fill="none" stroke="#3b3027" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <circle className="swipe-press" cx="22" cy="7" r="11" strokeWidth="1.8" />
      <path className="swipe-hand" fill="#fffaf0" d="M16.5 46 L16 13 Q15.6 4.5 22 4.4 Q28.3 4.6 28.2 13 L28 35 Q28.6 30.4 33.6 30.6 Q38.8 30.9 38.9 36.4 L39 39 Q39.8 34.8 44.6 35.1 Q49.7 35.5 49.8 41 L50 43.5 Q51 39.6 55.1 40.2 Q59.4 41 59.2 47 L59 61 Q58.6 75.5 45.5 79.5 L30 79.6 Q22.6 78.4 18.4 70.6 L8.4 55.2 Q5.4 50 9.2 47.1 Q13 44.6 16.5 49" />
      <path d="M19 11.5 Q22 9.2 25.2 11.4 M28.1 41 L28.2 35.5 M39 44 L39 39.6 M50 48 L50 44" strokeWidth="1.6" />
    </svg>
  </span>;
}
