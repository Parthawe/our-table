import { useId } from "react";
import type { PlateShape, Slot } from "../lib/live-types";
import { PaintFilters, PaintedFood } from "./painted-food";

export type SeatProgress = Record<Slot, { meal: boolean; listening: boolean }>;

// Each seat's place setting, painted in gouache with coloured-pencil and marker details, after
// Alfonssette's references (December 1): a cream placemat with a wavy rose border, a block-printed
// linen napkin tied with a cord, fork on the left, knife and spoon on the right, and a cream plate.
// The plate's rim is plain until that person answers the second question (what stayed with them);
// then its rim is painted in, motif by motif: cobalt folk flowers and a vine for the left seat,
// a yellow band with blue olives for the right. The settings never move; only paint is added.

const seatName = (slot: Slot) => slot === "A" ? "Left seat · A" : "Right seat · B";
const centres: Record<Slot, number> = { A: 250, B: 750 };
const CY = 150;
const ink = "#4b3f36";
const cream = "#f6efe0";
const plateWhite = "#fbf8f1";
const silver = "#a9a9a6";
const silverDark = "#6f6f6c";
// Server and browser can differ in the last floating-point digit; round so hydration matches.
const r2 = (value: number) => Math.round(value * 100) / 100;
const polar = (cx: number, radius: number, angle: number) => [r2(cx + Math.cos(angle) * radius), r2(CY + Math.sin(angle) * radius)] as const;

// Gouache: slightly wobbly edges and a dry, grainy surface. Pencil: a finer, scratchier wobble.
function Filters({ id }: { id: string }) {
  return <defs>
    <PaintFilters id={`${id}-food`} />
    <filter id={`${id}-gouache`} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="4" result="warp" />
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="6.5" xChannelSelector="R" yChannelSelector="G" result="wobble" />
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="dry" />
      <feComposite in="wobble" in2="dry" operator="in" />
    </filter>
    <filter id={`${id}-pencil`} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="scratch" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.5" result="tooth" />
      <feComposite in="scratch" in2="tooth" operator="in" />
    </filter>
  </defs>;
}

// A rectangle with scalloped long edges, like the reference placemats.
function scallopedMat(cx: number) {
  const x0 = cx - 205, x1 = cx + 205, y0 = CY - 128, y1 = CY + 128, bumps = 12, w = (x1 - x0) / bumps;
  let d = `M${x0 + 14} ${y0}`;
  for (let i = 0; i < bumps; i += 1) d += `q${w / 2} -7 ${w} 0`;
  d += `q14 0 14 14V${y1 - 14}q0 14 -14 14`;
  for (let i = 0; i < bumps; i += 1) d += `q${-w / 2} 7 ${-w} 0`;
  d += `q-14 0 -14 -14V${y0 + 14}q0 -14 14 -14Z`;
  return d.replace(`M${x0 + 14} ${y0}`, `M${x0 + 14} ${y0}`);
}
const wavyBorder = (cx: number) => {
  const x0 = cx - 188, x1 = cx + 188, y0 = CY - 112, y1 = CY + 112;
  const side = (ax: number, ay: number, bx: number, by: number) => {
    // A soft wave: one quadratic curve per half-wavelength, bulging alternately in and out.
    const steps = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 10));
    const nx = by === ay ? 0 : 1, ny = by === ay ? 1 : 0;
    let d = "";
    for (let i = 1; i <= steps; i += 1) {
      const t0 = (i - 1) / steps, t1 = i / steps, tm = (t0 + t1) / 2, bulge = i % 2 ? 4 : -4;
      const cxm = ax + (bx - ax) * tm + nx * bulge, cym = ay + (by - ay) * tm + ny * bulge;
      d += `Q${cxm.toFixed(1)} ${cym.toFixed(1)} ${(ax + (bx - ax) * t1).toFixed(1)} ${(ay + (by - ay) * t1).toFixed(1)}`;
    }
    return d;
  };
  return `M${x0} ${y0}${side(x0, y0, x1, y0)}${side(x1, y0, x1, y1)}${side(x1, y1, x0, y1)}${side(x0, y1, x0, y0)}`;
};

function Napkin({ cx, id }: { cx: number; id: string }) {
  const x = cx - 182, y = CY - 92, w = 46, h = 184;
  const flowers = [[0.5, 0.14], [0.3, 0.36], [0.7, 0.58], [0.4, 0.8], [0.72, 0.24], [0.28, 0.66]];
  return <g>
    <g filter={`url(#${id}-gouache)`}>
      <path d={`M${x + 3} ${y}H${x + w}l-2 ${h}H${x}Z`} fill="#ece2cf" />
      <path d={`M${x + w - 9} ${y}l-2 ${h}`} stroke="#d8ccb4" strokeWidth="5" />
      {flowers.map(([fx, fy], i) => <g key={i} fill="#b0683f" opacity="0.85">
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={r2(x + fx * w + Math.cos((a * Math.PI) / 180) * 3.6)} cy={r2(y + fy * h + Math.sin((a * Math.PI) / 180) * 3.6)} r="2.6" />)}
        <circle cx={x + fx * w} cy={y + fy * h} r="1.6" fill="#7c3f24" />
      </g>)}
    </g>
    {/* Cord tied round the middle, with two tassels */}
    <g filter={`url(#${id}-pencil)`} stroke="#8a6a45" fill="none" strokeLinecap="round">
      <path d={`M${x - 2} ${CY + 4}q${w / 2} 7 ${w + 4} -2`} strokeWidth="3" />
      <path d={`M${x + w / 2} ${CY + 6}q-6 18 -10 34M${x + w / 2} ${CY + 6}q4 18 10 32`} strokeWidth="2.2" />
      <path d={`M${x + w / 2 - 14} ${CY + 40}l4 14M${x + w / 2 - 10} ${CY + 40}l2 15M${x + w / 2 - 6} ${CY + 40}l0 13M${x + w / 2 + 6} ${CY + 38}l2 14M${x + w / 2 + 10} ${CY + 38}l4 13M${x + w / 2 + 14} ${CY + 38}l5 12`} strokeWidth="1.4" />
    </g>
  </g>;
}

function Cutlery({ cx, id, only }: { cx: number; id: string; only?: "fork" | "knife-spoon" }) {
  const fx = cx - 118, kx = cx + 116, sx = cx + 146, top = CY - 84, bottom = CY + 92;
  const fork = only !== "knife-spoon", knifeSpoon = only !== "fork";
  return <g>
    <g filter={`url(#${id}-gouache)`} fill={silver}>
      {/* Fork: four tines, a neck, a long handle */}
      {fork && <path d={`M${fx - 9} ${top}v26q0 12 9 14v${bottom - top - 46}q0 6 4 6h0q4 0 4 -6v${-(bottom - top - 46)}q9 -2 9 -14v-26h-3v24h-2.5v-24h-3v24h-2.5v-24h-3v24h-2.5v-24z`} />}
      {/* Knife: rounded blade, then the handle; then the spoon */}
      {knifeSpoon && <>
        <path d={`M${kx - 4} ${top}q9 6 9 34v18h-9z`} />
        <rect x={kx - 4.5} y={top + 48} width="9" height={bottom - top - 48} rx="4.5" />
        <ellipse cx={sx} cy={top + 18} rx="11" ry="17" />
        <rect x={sx - 3.5} y={top + 32} width="7" height={bottom - top - 32} rx="3.5" />
      </>}
    </g>
    {/* Marker highlights and a pencil edge */}
    <g filter={`url(#${id}-pencil)`} fill="none" strokeLinecap="round">
      {fork && <path d={`M${fx + 2} ${top + 46}v${bottom - top - 56}`} stroke="#f2f2ef" strokeWidth="1.8" />}
      {knifeSpoon && <>
        <path d={`M${kx - 1} ${top + 8}q4 6 4 30M${kx} ${top + 60}v${bottom - top - 70}M${sx - 4} ${top + 8}q-3 8 0 18M${sx} ${top + 38}v${bottom - top - 46}`} stroke="#f2f2ef" strokeWidth="1.8" />
        <path d={`M${kx + 4.5} ${top + 56}v${bottom - top - 60}M${sx + 3.5} ${top + 34}v${bottom - top - 38}`} stroke={silverDark} strokeWidth="1.2" />
      </>}
    </g>
  </g>;
}

// The two rim paintings. Each motif fades in a moment after the last.
function FolkRim({ cx, on, id }: { cx: number; on: boolean; id: string }) {
  const stars = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  return <g className="rim-paint" filter={`url(#${id}-gouache)`}>
    <circle cx={cx} cy={CY} r="80" fill="none" stroke="#6f9a5a" strokeWidth="1.8" className="rim-motif" style={{ opacity: on ? 0.9 : 0, transitionDelay: "0ms" }} />
    {stars.map((a, i) => {
      const [x, y] = polar(cx, 80, a);
      const [bx, by] = polar(cx, 80, a + 0.31);
      const [lx, ly] = polar(cx, 82, a + 0.2);
      return <g key={i} className="rim-motif" style={{ opacity: on ? 1 : 0, transitionDelay: `${150 + i * 140}ms` }}>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const b = a + (k * Math.PI) / 3;
          const px = r2(x + Math.cos(b) * 4.6), py = r2(y + Math.sin(b) * 4.6);
          return <ellipse key={k} cx={px} cy={py} rx="3.6" ry="1.9" transform={`rotate(${r2((b * 180) / Math.PI)} ${px} ${py})`} fill="#3d5a9e" />;
        })}
        <circle cx={x} cy={y} r="2.2" fill="#d9b452" />
        <circle cx={bx} cy={by} r="2.4" fill="#c9708a" />
        <ellipse cx={lx} cy={ly} rx="3.4" ry="1.5" fill="#6f9a5a" transform={`rotate(${r2((a * 180) / Math.PI + 60)} ${lx} ${ly})`} />
      </g>;
    })}
  </g>;
}
function OliveRim({ cx, on, id }: { cx: number; on: boolean; id: string }) {
  const olives = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2 + 0.2);
  return <g className="rim-paint" filter={`url(#${id}-gouache)`}>
    <circle cx={cx} cy={CY} r="80.5" fill="none" stroke="#e8c14e" strokeWidth="19" className="rim-motif" style={{ opacity: on ? 0.95 : 0, transitionDelay: "0ms" }} />
    <circle cx={cx} cy={CY} r="90" fill="none" stroke="#4a6fb3" strokeWidth="2" strokeDasharray="1.5 4" strokeLinecap="round" className="rim-motif" style={{ opacity: on ? 1 : 0, transitionDelay: "200ms" }} />
    {olives.map((a, i) => {
      const [x, y] = polar(cx, 80, a), deg = r2((a * 180) / Math.PI);
      const [sx, sy] = polar(cx, 80, a - 0.22), [qx, qy] = polar(cx, 84, a - 0.11), [lx, ly] = polar(cx, 77, a - 0.17);
      return <g key={i} className="rim-motif" style={{ opacity: on ? 1 : 0, transitionDelay: `${350 + i * 150}ms` }}>
        <path d={`M${sx} ${sy}Q${qx} ${qy} ${x} ${y}`} stroke="#5f8a45" strokeWidth="1.4" fill="none" />
        <ellipse cx={lx} cy={ly} rx="5.5" ry="2.2" fill="#5f8a45" transform={`rotate(${r2(deg + 70)} ${lx} ${ly})`} />
        <ellipse cx={x} cy={y} rx="5" ry="4" fill="#3f5fa8" transform={`rotate(${deg} ${x} ${y})`} />
        <ellipse cx={r2(x - 1.4)} cy={r2(y - 1.2)} rx="1.4" ry="0.9" fill="#a9c0ea" />
      </g>;
    })}
  </g>;
}

// The shared dish, painted inside this seat's plate. Shapes are drawn for a 400 × 400 plate whose
// food sits within 152 of the centre; they're scaled into this plate's well.
function Food({ cx, shapes, selected, id }: { cx: number; shapes: PlateShape[]; selected?: string | null; id: string }) {
  const s = 70 / 152;
  return <g className="setting-food" transform={`translate(${r2(cx - 200 * s)} ${r2(CY - 200 * s)}) scale(${r2(s)})`}>
    <PaintedFood shapes={shapes} selected={selected} id={`${id}-food`} />
  </g>;
}

function Setting({ slot, progress, id, mat, food, selected }: { slot: Slot; progress: SeatProgress[Slot]; id: string; mat: boolean; food?: PlateShape[]; selected?: string | null }) {
  const cx = centres[slot];
  return <g>
    {/* Placemat (left out when the page itself draws the mat round this seat's information) */}
    {mat && <g filter={`url(#${id}-gouache)`}>
      <path d={scallopedMat(cx)} fill={cream} />
    </g>}
    {mat && <path d={wavyBorder(cx)} fill="none" stroke="#c4868b" strokeWidth="1.8" filter={`url(#${id}-pencil)`} />}
    <Napkin cx={cx} id={id} />
    <Cutlery cx={cx} id={id} />
    <PlateBody slot={slot} progress={progress} id={id} food={food} selected={selected} />
  </g>;
}

// The plate alone: a soft shadow, the rim, the well, the rim painting and (once ready) the dish.
function PlateBody({ slot, progress, id, food, selected }: { slot: Slot; progress: SeatProgress[Slot]; id: string; food?: PlateShape[]; selected?: string | null }) {
  const cx = centres[slot];
  return <g>
    <g filter={`url(#${id}-gouache)`}>
      <circle cx={cx + 3} cy={CY + 4} r="93" fill="#dcdcd2" opacity="0.6" />
      <circle cx={cx} cy={CY} r="93" fill={plateWhite} />
      <circle cx={cx} cy={CY} r="66" fill={progress.meal ? "#fdfbf5" : "#fcfbf7"} />
    </g>
    <circle cx={cx} cy={CY} r="66" fill="none" stroke="#d6d3c4" strokeWidth="1.4" filter={`url(#${id}-pencil)`} />
    <circle cx={cx} cy={CY} r="93" fill="none" stroke={ink} strokeOpacity="0.3" strokeWidth="1.2" filter={`url(#${id}-pencil)`} />
    {slot === "A" ? <FolkRim cx={cx} on={progress.listening} id={id} /> : <OliveRim cx={cx} on={progress.listening} id={id} />}
    {food && <Food cx={cx} shapes={food} selected={selected} id={id} />}
  </g>;
}

// Corner seating draws each seat as separate pieces so the page can put that person's question and
// button inside the plate itself: the napkin and fork, the plate, and the knife and spoon.
export function PlateArt({ slot, progress, food, selected, label }: { slot: Slot; progress: SeatProgress; food?: PlateShape[]; selected?: string | null; label?: string }) {
  const id = useId().replace(/:/g, "");
  const cx = centres[slot];
  return <svg className="plate-art" viewBox={`${cx - 98} ${CY - 98} 196 196`} {...(food && label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Filters id={id} />
    <PlateBody slot={slot} progress={progress[slot]} id={id} food={food} selected={selected} />
  </svg>;
}
export function CutleryArt({ slot, side }: { slot: Slot; side: "left" | "right" }) {
  const id = useId().replace(/:/g, "");
  const cx = centres[slot];
  return <svg className={`cutlery-art cutlery-${side}`} viewBox={side === "left" ? `${cx - 198} ${CY - 108} 100 216` : `${cx + 98} ${CY - 108} 76 216`} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Filters id={id} />
    {side === "left" ? <><g transform={`rotate(-3.5 ${cx - 160} ${CY})`}><Napkin cx={cx} id={id} /></g><g transform={`rotate(2.2 ${cx - 118} ${CY})`}><Cutlery cx={cx} id={id} only="fork" /></g></> :
      <g transform={`rotate(-1.8 ${cx + 130} ${CY})`}><Cutlery cx={cx} id={id} only="knife-spoon" /></g>}
  </svg>;
}

// The place settings on the tablecloth. Labels underneath say in words what the paint shows.
// With `only`, it draws just that seat's setting (corner and phone layouts give each seat its own side).
export function TableSettings({ progress, compact = false, only, mat = true, food, selected, label }: {
  progress: SeatProgress; compact?: boolean; only?: Slot; mat?: boolean; food?: PlateShape[]; selected?: string | null; label?: string;
}) {
  const id = useId().replace(/:/g, "");
  const lit = progress.A.meal && progress.B.meal && progress.A.listening && progress.B.listening;
  const status = (slot: Slot) => {
    const parts = [progress[slot].meal && "meal memory shared", progress[slot].listening && "listening shared"].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  };
  const slots: Slot[] = only ? [only] : ["A", "B"];
  return <div className={`table-settings${compact ? " compact" : ""}${only ? " single" : ""}`}>
    <svg viewBox={only ? mat ? `${centres[only] - 215} 12 430 276` : `${centres[only] - 192} 46 362 210` : "0 0 1000 300"} {...(food && label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Filters id={id} />
      {slots.map((slot) => <Setting key={slot} slot={slot} progress={progress[slot]} id={id} mat={mat} food={food} selected={selected} />)}
      {!only && <CandleShape lit={lit} id={id} />}
    </svg>
    <div className="settings-labels">
      {slots.map((slot) => <p key={slot} className={`seat-${slot.toLowerCase()}`}>
        <span className="seat-name">{seatName(slot)}</span>
        {status(slot) && <span className="seat-progress">{status(slot)}</span>}
      </p>)}
    </div>
  </div>;
}

function CandleShape({ lit, id, x = 500 }: { lit: boolean; id: string; x?: number }) {
  return <g>
    <g filter={`url(#${id}-gouache)`}>
      <ellipse cx={x} cy="232" rx="34" ry="9" fill="#c9a36a" />
      <path d={`M${x - 14} 228V128q14 -6 28 0V228z`} fill="#f3e7cf" />
      <path d={`M${x + 6} 130V226`} stroke="#e3d3b4" strokeWidth="5" />
    </g>
    <path d={`M${x} 122v-10`} stroke="#4b3f36" strokeWidth="2.2" filter={`url(#${id}-pencil)`} />
    <g className="candle-flame" style={{ opacity: lit ? 1 : 0 }} filter={`url(#${id}-gouache)`}>
      <path d={`M${x} 70c12 15 15 26 0 40c-15 -14 -12 -25 0 -40z`} fill="#e9b44c" />
      <path d={`M${x} 88c5 6 5 11 0 16c-5 -5 -5 -10 0 -16z`} fill="#c8553d" />
    </g>
  </g>;
}

// The candle on its own, for the shared middle of the corner and phone layouts.
export function Candle({ lit }: { lit: boolean }) {
  const id = useId().replace(/:/g, "");
  return <svg className="candle" viewBox="450 50 100 200" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Filters id={id} />
    <CandleShape lit={lit} id={id} />
  </svg>;
}
