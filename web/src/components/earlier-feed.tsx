"use client";

import { useEffect, useRef, useState } from "react";
import type { SavedPlate } from "../lib/live-types";
import { LivePlate } from "./live-plate";
import "./earlier-feed.css";

// Earlier pairs' dishes on the open part of the corner table, after naming (Parth's mockup, December 1).
// Each dish is the size of a seat plate. They sit in a staggered grid: lanes parallel to the screen's
// diagonal, plates close together along each lane, lanes about two plates apart. Dragging, swiping or
// scrolling moves every lane along that diagonal at once. Dishes run off the top and right edges and
// fade out just above the bottom seat's setting, as if sliding under the table edge. Newest dishes sit
// nearest the seats; older ones come in from the top-right. Tapping a dish shows its foods.
// The seats never move: only this layer's dishes are repositioned.

const MAX_DISHES = 60;
const ALONG = 1.05; // spacing along a lane, in plate sizes
const ACROSS = 2.03; // horizontal distance between lanes, in plate sizes
const FADE_LEFT = 0.15; // fade beside the left seat's setting, in plate sizes
const FADE_TOP = 0.55, FADE_END = 0.2; // fade above the bottom seat's setting: opaque above TOP, gone at END
const TAP_SLOP = 8; // px a pointer may move before a tap becomes a drag
const EASE = 0.2; // share of the remaining distance covered per 16 ms frame
const FLING = 260; // ms of release velocity carried into the glide
const RUBBER = 0.35; // how far a drag past either end follows the finger

type Cell = { x: number; y: number; key: number; mid: number }; // rest centre; order key; scroll that centres it
type Geometry = {
  ux: number; uy: number; // unit direction of a lane, towards the top-right
  size: number; gain: number; max: number; // plate size; screen-to-lane gain; furthest scroll
  cells: Cell[]; // one per shown dish, newest first
  w: number; h: number;
};

const foods = (plate: SavedPlate) => plate.components.map((item) => item.label).join(" · ");
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Lays the lattice over the open table and picks a cell for each dish.
function layout(w: number, h: number, size: number, left: number, bottom: number, count: number): Geometry {
  const length = Math.hypot(w, h) || 1;
  const ux = w / length, uy = -h / length;
  const step = size * ALONG, r = size / 2;
  const fadeLeft = left + size * FADE_LEFT, solidBottom = bottom - size * FADE_TOP, goneBottom = bottom - size * FADE_END;
  const seen = (x: number, y: number) => x + r > fadeLeft && x - r < w && y + r > 0 && y - r < goneBottom;
  const whole = (x: number, y: number) => x - r >= fadeLeft && x + r <= w && y - r >= 0 && y + r <= solidBottom;
  // One lane passes through a point just right of the left setting and above the bottom one.
  const ax = left + size * 0.68, ay = bottom - size * 0.85;
  const lanes: { cells: Cell[]; whole: Cell[] }[] = [];
  for (let j = -8; j <= 8; j += 1) {
    const at = (k: number) => ({ x: ax + j * size * ACROSS + k * step * ux, y: ay + k * step * uy });
    let first = Infinity, last = -Infinity, firstWhole = Infinity, lastWhole = -Infinity;
    for (let k = -40; k <= 40; k += 1) {
      const p = at(k);
      if (seen(p.x, p.y)) { first = Math.min(first, k); last = Math.max(last, k); }
      if (whole(p.x, p.y)) { firstWhole = Math.min(firstWhole, k); lastWhole = Math.max(lastWhole, k); }
    }
    if (first === Infinity) continue;
    const middle = firstWhole === Infinity ? (first + last) / 2 : (firstWhole + lastWhole) / 2;
    // Every cell from the lane's first visible one onwards; those past the top-right come in later.
    const cells: Cell[] = [], wholeCells: Cell[] = [];
    for (let k = first; k <= last + count; k += 1) {
      const p = at(k);
      const cell = { ...p, key: (k - last) * step, mid: (k - middle) * step };
      cells.push(cell);
      if (k >= firstWhole && k <= lastWhole) wholeCells.push(cell);
    }
    lanes.push({ cells, whole: wholeCells });
  }
  // A few dishes take only places where the whole plate shows; more fill the grid in the order
  // the stream brings places into view.
  const whole_ = lanes.flatMap((lane) => lane.whole).sort((a, b) => a.key - b.key);
  const all = lanes.flatMap((lane) => lane.cells).sort((a, b) => a.key - b.key);
  const cells = (count <= whole_.length ? whole_ : all).slice(0, count);
  const max = Math.max(0, ...cells.map((cell) => cell.key + step));
  return { ux, uy, size, gain: 1 / (Math.abs(ux) + Math.abs(uy)), max, cells, w, h };
}

export function EarlierFeed({ plates }: { plates: SavedPlate[] }) {
  const layer = useRef<HTMLDivElement>(null);
  const dishes = useRef<(HTMLButtonElement | null)[]>([]);
  const geo = useRef<Geometry | null>(null);
  const motion = useRef({ s: 0, target: 0, frame: 0, last: 0 });
  const drag = useRef<{ id: number; x: number; y: number; s: number; moved: boolean; samples: { t: number; s: number }[] } | null>(null);
  const suppressClick = useRef(false);
  const [open, setOpen] = useState<string | null>(null);
  const [size, setSize] = useState(0);
  // The layer element as state too, so the measuring and wheel effects attach once it exists.
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const attach = (element: HTMLDivElement | null) => { layer.current = element; setNode(element); };
  const shown = plates.slice(0, MAX_DISHES);
  const count = shown.length;

  // s is how far the stream has moved towards the bottom-left; 0 is the newest dishes by the seats.
  const clamp = (value: number, g: Geometry) => Math.min(g.max, Math.max(0, value));

  const paint = () => {
    const g = geo.current;
    if (!g) return;
    const { s } = motion.current;
    dishes.current.forEach((dish, index) => {
      const cell = g.cells[index];
      if (!dish || !cell) return;
      const x = cell.x - g.ux * s, y = cell.y - g.uy * s;
      dish.style.transform = `translate3d(${(x - g.size / 2).toFixed(1)}px, ${(y - g.size / 2).toFixed(1)}px, 0)`;
      // Dishes well off the cloth stop being drawn.
      dish.style.visibility = x < -g.size || x > g.w + g.size || y < -g.size || y > g.h + g.size ? "hidden" : "visible";
    });
  };

  const tick = (now: number) => {
    const m = motion.current;
    m.frame = 0;
    if (!geo.current) return;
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
  // A movement on screen, as distance towards the bottom-left along the lanes.
  const along = (x: number, y: number, g: Geometry) => (-x * Math.sign(g.ux) - y * Math.sign(g.uy)) * g.gain;
  const glideTo = (value: number) => { const g = geo.current; if (!g) return; motion.current.target = clamp(value, g); run(); };

  // Measure the seat plate and the two settings; everything else follows from them.
  useEffect(() => {
    const element = node;
    const table = element?.closest(".seats-layout");
    if (!element || !table) return;
    const measure = () => {
      const plate = table.querySelector(".seat-b .seat-plate") ?? table.querySelector(".seat-plate");
      const box = element.getBoundingClientRect();
      const plateBox = plate?.getBoundingClientRect();
      if (!plateBox?.width || !box.width) return;
      const leftSetting = (table.querySelector(".seat-a .seat-place") ?? table.querySelector(".seat-a"))?.getBoundingClientRect();
      const bottomSetting = (table.querySelector(".seat-b .seat-place") ?? table.querySelector(".seat-b"))?.getBoundingClientRect();
      const size = plateBox.width;
      const left = (leftSetting ? leftSetting.right : box.left) - box.left;
      const bottom = (bottomSetting ? bottomSetting.top : box.bottom) - box.top;
      const g = layout(box.width, box.height, size, left, bottom, count);
      geo.current = g;
      // The fade follows the settings, so it moves with them if they change size.
      element.style.setProperty("--feed-left", `${left.toFixed(0)}px`);
      element.style.setProperty("--feed-left-solid", `${(left + size * FADE_LEFT).toFixed(0)}px`);
      element.style.setProperty("--feed-solid", `${(bottom - size * FADE_TOP).toFixed(0)}px`);
      element.style.setProperty("--feed-gone", `${(bottom - size * FADE_END).toFixed(0)}px`);
      const m = motion.current;
      m.s = clamp(m.s, g); m.target = clamp(m.target, g);
      setSize(size);
      paint();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    table.querySelectorAll(".seat-plate, .seat-place").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [node, count]);

  // Wheel and trackpad move the stream and never the page.
  useEffect(() => {
    const element = node;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const g = geo.current;
      if (!g) return;
      const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? element.clientHeight : 1;
      // Scrolling down or right goes further into the feed, towards older dishes: they come in from the
      // top-right and the newer ones slide under the table edge. Scrolling up or left comes back.
      glideTo(motion.current.target + (event.deltaY + event.deltaX) * unit);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node, count]);

  useEffect(() => () => cancelAnimationFrame(motion.current.frame), []);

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
    if (s > g.max) s = g.max + (s - g.max) * RUBBER; else if (s < 0) s *= RUBBER;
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

  // Bring a dish to the middle of its lane's open stretch if part of it is hidden or faded.
  const reveal = (index: number) => {
    const g = geo.current, cell = g?.cells[index];
    if (!g || !cell) return;
    const s = motion.current.target, r = g.size / 2;
    const x = cell.x - g.ux * s, y = cell.y - g.uy * s;
    const box = layer.current;
    const solid = parseFloat(box?.style.getPropertyValue("--feed-solid") || `${g.h}`);
    const leftSolid = parseFloat(box?.style.getPropertyValue("--feed-left-solid") || "0");
    if (x - r < leftSolid || x + r > g.w || y - r < 0 || y + r > solid) glideTo(cell.mid);
  };

  if (!count) return null;
  return <div className="earlier-feed" ref={attach} role="region" aria-label="Earlier pairs' dishes. Drag or scroll to move them."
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
