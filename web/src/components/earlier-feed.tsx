"use client";

import { useEffect, useRef, useState } from "react";
import type { SavedPlate } from "../lib/live-types";
import { LivePlate } from "./live-plate";
import "./earlier-feed.css";

// Earlier pairs' dishes on the open part of the corner table, after naming. They sit on one line from
// the screen's top-right corner to the corner where the two placemats meet, newest first, each the size
// of a seat plate. Dragging, swiping or scrolling moves the whole stream along that line; dishes leaving
// the open table slide under the placemats or off the edge of the cloth. Tapping a dish shows its foods.
// The seats never move: only this layer's dishes are repositioned.

const MAX_DISHES = 40;
const GAP = 0.12; // space between dishes, as a share of the plate size
const TAP_SLOP = 8; // px a pointer may move before a tap becomes a drag
const EASE = 0.2; // share of the remaining distance covered per 16 ms frame
const FLING = 260; // ms of release velocity carried into the glide
const RUBBER = 0.35; // how far a drag past either end follows the finger

type Geometry = {
  ox: number; oy: number; // the screen's top-right corner, in layer coordinates
  dx: number; dy: number; // unit direction towards the placemats' corner
  size: number; step: number;
  open: [number, number]; // range of positions along the line where a whole dish is on the open table
  gain: number; // turns a screen movement into a movement along the line
};

const foods = (plate: SavedPlate) => plate.components.map((item) => item.label).join(" · ");
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function EarlierFeed({ plates }: { plates: SavedPlate[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const dishes = useRef<(HTMLButtonElement | null)[]>([]);
  const geo = useRef<Geometry | null>(null);
  const motion = useRef({ s: 0, target: 0, frame: 0, last: 0, placed: false });
  const drag = useRef<{ id: number; x: number; y: number; s: number; moved: boolean; samples: { t: number; s: number }[] } | null>(null);
  const suppressClick = useRef(false);
  const [open, setOpen] = useState<string | null>(null);
  const [size, setSize] = useState(0);
  const shown = plates.slice(0, MAX_DISHES);
  const count = shown.length;

  // The stream may run from the newest dish at the top of the open stretch to the oldest one there.
  const bounds = (g: Geometry): [number, number] => [g.open[0] - (count - 1) * g.step, g.open[0]];
  const clamp = (value: number, g: Geometry) => { const [lo, hi] = bounds(g); return Math.min(hi, Math.max(lo, value)); };

  const paint = () => {
    const g = geo.current;
    if (!g) return;
    const { s } = motion.current;
    dishes.current.forEach((dish, index) => {
      if (!dish) return;
      const t = s + index * g.step;
      const x = g.ox + g.dx * t - g.size / 2, y = g.oy + g.dy * t - g.size / 2;
      dish.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      // Dishes far under the mats or past the cloth's edge stop being drawn.
      dish.style.visibility = t < -g.size || t > g.open[1] + 3 * g.step ? "hidden" : "visible";
    });
  };

  const tick = (now: number) => {
    const m = motion.current, g = geo.current;
    m.frame = 0;
    if (!g) return;
    const dt = Math.min(64, m.last ? now - m.last : 16);
    m.last = now;
    if (!drag.current?.moved) {
      const remaining = m.target - m.s;
      m.s = Math.abs(remaining) < 0.3 ? m.target : m.s + remaining * (1 - Math.pow(1 - EASE, dt / 16));
    }
    paint();
    if (m.s !== m.target && !drag.current?.moved) m.frame = requestAnimationFrame(tick);
    else m.last = 0;
  };
  const run = () => {
    const m = motion.current;
    if (reducedMotion()) { m.s = m.target; paint(); return; }
    if (!m.frame) m.frame = requestAnimationFrame(tick);
  };
  const glideTo = (value: number) => { const g = geo.current; if (!g) return; motion.current.target = clamp(value, g); run(); };

  // Measure the seat plate and the two placemats; everything else follows from them.
  useEffect(() => {
    const element = layer.current;
    const table = element?.closest(".seats-layout");
    if (!element || !table) return;
    const measure = () => {
      const plate = table.querySelector(".seat-b .seat-plate") ?? table.querySelector(".seat-plate");
      const box = element.getBoundingClientRect();
      const plateBox = plate?.getBoundingClientRect();
      const left = table.querySelector(".seat-a")?.getBoundingClientRect();
      const bottom = table.querySelector(".seat-b")?.getBoundingClientRect();
      if (!plateBox?.width || !box.width) return;
      const size = plateBox.width, r = size / 2;
      const ox = box.width, oy = 0;
      const cx = (left ? left.right : box.left) - box.left, cy = (bottom ? bottom.top : box.bottom) - box.top;
      const length = Math.hypot(cx - ox, cy - oy) || 1;
      const dx = (cx - ox) / length, dy = (cy - oy) / length;
      // A whole dish is on the open table once it clears the top and right edges and before it touches a mat.
      const enter = Math.max(r / Math.max(dy, 0.05), r / Math.max(-dx, 0.05));
      const leave = Math.min((cy - r) / Math.max(dy, 0.05), (ox - cx - r) / Math.max(-dx, 0.05));
      const g: Geometry = { ox, oy, dx, dy, size, step: size * (1 + GAP), open: [Math.min(enter, length / 2), Math.max(leave, Math.min(enter, length / 2))], gain: 1 / (Math.abs(dx) + Math.abs(dy)) };
      geo.current = g;
      const m = motion.current;
      if (!m.placed) { m.s = m.target = g.open[0]; m.placed = true; }
      else { m.s = clamp(m.s, g); m.target = clamp(m.target, g); }
      setSize(size);
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const plate = table.querySelector(".seat-plate");
    if (plate) observer.observe(plate);
    return () => observer.disconnect();
    // paint and clamp read refs only; the stream is re-measured when the plates change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // Wheel and trackpad move the stream and never the page.
  useEffect(() => {
    const element = layer.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const g = geo.current;
      if (!g) return;
      const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? element.clientHeight : 1;
      // Content moves opposite the wheel delta; project that movement onto the line.
      const ds = (-event.deltaX * Math.sign(g.dx) - event.deltaY * Math.sign(g.dy)) * unit * g.gain;
      glideTo(motion.current.target + ds);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  useEffect(() => () => cancelAnimationFrame(motion.current.frame), []);

  const along = (x: number, y: number, g: Geometry) => (x * Math.sign(g.dx) + y * Math.sign(g.dy)) * g.gain;

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    const m = motion.current;
    m.target = m.s; // catch the stream where it is
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, s: m.s, moved: false, samples: [{ t: event.timeStamp, s: m.s }] };
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current, g = geo.current;
    if (!d || !g || d.id !== event.pointerId) return;
    const mx = event.clientX - d.x, my = event.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(mx, my) < TAP_SLOP) return;
      d.moved = true;
      layer.current?.setPointerCapture(event.pointerId);
    }
    let s = d.s + along(mx, my, g);
    const [lo, hi] = bounds(g);
    if (s > hi) s = hi + (s - hi) * RUBBER; else if (s < lo) s = lo - (lo - s) * RUBBER;
    const m = motion.current;
    m.s = m.target = s;
    d.samples.push({ t: event.timeStamp, s });
    if (d.samples.length > 6) d.samples.shift();
    paint();
  };
  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== event.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    suppressClick.current = true;
    window.setTimeout(() => { suppressClick.current = false; }, 0);
    const first = d.samples[0], last = d.samples[d.samples.length - 1];
    const velocity = last.t > first.t && event.type === "pointerup" ? (last.s - first.s) / (last.t - first.t) : 0;
    glideTo(motion.current.s + (reducedMotion() ? 0 : velocity * FLING));
  };

  // Bring a dish fully onto the open table if part of it is under a mat or off the cloth.
  const reveal = (index: number) => {
    const g = geo.current;
    if (!g) return;
    const t = motion.current.target + index * g.step;
    if (t < g.open[0]) glideTo(g.open[0] - index * g.step);
    else if (t > g.open[1]) glideTo(g.open[1] - index * g.step);
  };

  if (!count) return null;
  return <div className="earlier-feed" ref={layer} role="region" aria-label="Earlier pairs' dishes. Drag or scroll to move them."
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}
    onClickCapture={(event) => { if (suppressClick.current) { event.stopPropagation(); event.preventDefault(); } }}
    onClick={(event) => { if (!(event.target as Element).closest(".feed-dish")) setOpen(null); }}
    onScroll={(event) => { event.currentTarget.scrollTop = 0; event.currentTarget.scrollLeft = 0; }}>
    {shown.map((plate, index) => {
      const isOpen = open === plate.id;
      return <button key={plate.id} type="button" ref={(element) => { dishes.current[index] = element; }}
        className={`feed-dish${isOpen ? " open" : ""}`} style={{ width: size || undefined, height: size || undefined, visibility: size ? undefined : "hidden" }}
        aria-expanded={isOpen} aria-label={`Earlier pair's dish: ${foods(plate)}`}
        // Keyboard focus brings the dish out; a pointer press must not move it before the tap lands.
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) reveal(index); }}
        onClick={() => { setOpen(isOpen ? null : plate.id); reveal(index); }}>
        <LivePlate shapes={plate.shapes} label="" />
        {isOpen && <span className="feed-label">{foods(plate)}</span>}
      </button>;
    })}
  </div>;
}
