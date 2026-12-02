"use client";

import { useRef, useState } from "react";
import type { Slot } from "../lib/live-types";
import type { Note } from "../lib/facing-flow";

// A seat's pile of post-it notes. The top note is the current question; the person slides it off the
// plate with a finger when they're ready. Under it, a few edges show how many notes are left. After a
// slide, the next note waits dimmed until the other person has slid theirs.
//
// Drags are measured in the seat's own frame: seat A's half of the table is turned 180°, so a
// movement on the screen is reversed before it moves the note.

const THROW = 110; // px (scaled by --u) a note must travel, or a quick flick, to count as a slide
const FLICK = 0.6; // px per ms

export function NotePile({ slot, note, next, remaining, slid, waiting, canSlide, onSlide, flyTo }: {
  slot: Slot;
  note: Note | null;
  next: Note | null; // shown dimmed under a slid note
  remaining: number; // notes left after the current one, for the pile's thickness
  slid: boolean;
  waiting: boolean; // this seat has slid and waits for the other
  canSlide: boolean;
  onSlide: (slot: Slot) => void;
  flyTo?: [number, number]; // where a slid note goes, in the seat's frame (the replay picks a direction)
}) {
  const layers = Math.min(remaining, 4);
  return <div className={`note-pile${waiting ? " is-waiting" : ""}`}>
    {Array.from({ length: layers }, (_, i) => <div key={i} className="note-edge" style={{ "--i": layers - i } as React.CSSProperties} />)}
    {next && slid && <div className="post-it is-next" aria-hidden="true"><p>{next.text}</p></div>}
    {/* Keyed by note, so each new note starts in place. */}
    {note && <TopNote key={note.key} slot={slot} note={note} slid={slid} canSlide={canSlide} onSlide={onSlide} flyTo={flyTo} />}
  </div>;
}

function TopNote({ slot, note, slid, canSlide, onSlide, flyTo }: {
  slot: Slot; note: Note; slid: boolean; canSlide: boolean; onSlide: (slot: Slot) => void; flyTo?: [number, number];
}) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [thrown, setThrown] = useState<[number, number] | null>(null);
  const [nudge, setNudge] = useState(0);
  const pointer = useRef<{ id: number; x: number; y: number; t: number; scale: number } | null>(null);
  // A slide that came from elsewhere (the replay, or the hidden key) still throws the note.
  const away = slid ? thrown ?? flyTo ?? [760, -120] : null;

  const flip = slot === "A" ? -1 : 1;
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (slid) return;
    const box = event.currentTarget.getBoundingClientRect();
    const scale = box.width / event.currentTarget.offsetWidth || 1;
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, t: event.timeStamp, scale };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    const dx = (event.clientX - p.x) * flip / p.scale, dy = (event.clientY - p.y) * flip / p.scale;
    // A note that can't go yet only gives a little, then springs back.
    setDrag(canSlide ? { x: dx, y: dy } : { x: dx * 0.15, y: dy * 0.15 });
  };
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const p = pointer.current;
    if (!p || p.id !== event.pointerId) return;
    pointer.current = null;
    const dx = (event.clientX - p.x) * flip / p.scale, dy = (event.clientY - p.y) * flip / p.scale;
    const distance = Math.hypot(dx, dy), speed = distance / Math.max(1, event.timeStamp - p.t);
    setDrag(null);
    if (!canSlide) { if (distance > 12) setNudge((n) => n + 1); return; }
    if (distance > THROW || (distance > 30 && speed > FLICK)) {
      const k = 900 / Math.max(1, distance);
      setThrown([dx * k, dy * k]);
      onSlide(slot);
    }
  };

  return <div role="button" tabIndex={0}
    aria-label={canSlide ? `${note.text} Slide this note away when you're ready.` : note.text}
    className={`post-it${note.key === "intro" ? " is-intro" : ""}${drag ? " is-dragging" : ""}${away ? " is-gone" : ""}${nudge ? ` nudge-${nudge % 2}` : ""}`}
    style={away ? { translate: `${away[0]}px ${away[1]}px`, rotate: `${away[0] > 0 ? 14 : -14}deg` } : drag ? { translate: `${drag.x}px ${drag.y}px`, rotate: `${drag.x / 30}deg` } : undefined}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { pointer.current = null; setDrag(null); }}
    onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && canSlide && !slid) { event.preventDefault(); onSlide(slot); } }}>
    <p>{note.text}{note.key === "intro" && <span className="note-arrow" aria-hidden="true"> →</span>}</p>
  </div>;
}
