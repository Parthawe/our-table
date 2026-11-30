import type { Slot } from "../lib/live-types";
import { quietThread, seatThread } from "./embroidery";
import { stitchedMotifPaths } from "./motif-paths";

export type SeatProgress = Record<Slot, { meal: boolean; listening: boolean }>;

const stitch = "7 3.4";
const centres: Record<Slot, number> = { A: 240, B: 720 };
const seatName = (slot: Slot) => slot === "A" ? "Left seat · A" : "Right seat · B";
const dots = Array.from({ length: 30 }, (_, i) => (i / 30) * Math.PI * 2);

function Setting({ slot, progress }: { slot: Slot; progress: SeatProgress[Slot] }) {
  const cx = centres[slot];
  const cy = 150;
  const colour = seatThread[slot];
  return <g>
    {/* Fork */}
    <path className="settings-thread" d={`M${cx - 157} 82v32M${cx - 145} 82v32M${cx - 133} 82v32M${cx - 157} 114c0 16 24 16 24 0M${cx - 145} 126V222`}
      stroke={progress.listening ? colour : quietThread} strokeWidth="3" strokeDasharray={stitch} />
    {/* Spoon */}
    <path className="settings-thread" d={`M${cx + 145} 82c-12 0-14 14-14 22s6 20 14 20 14-12 14-20-2-22-14-22zM${cx + 145} 124V222`}
      stroke={progress.listening ? colour : quietThread} strokeWidth="3" strokeDasharray={stitch} />
    {/* Plate: rim, then the inner well as a dotted line */}
    <circle className="settings-thread" cx={cx} cy={cy} r="100" stroke={progress.meal ? colour : quietThread} strokeWidth="3.2" strokeDasharray="8 4" />
    <circle cx={cx} cy={cy} r="76" stroke={quietThread} strokeWidth="2.4" strokeDasharray="0.1 7" />
    {/* After the listening turn: a border of French knots */}
    <g className="settings-add" opacity={progress.listening ? 1 : 0} fill={colour} stroke="none">
      {dots.map((angle, i) => <circle key={i} cx={cx + Math.cos(angle) * 88} cy={cy + Math.sin(angle) * 88} r="2.8" />)}
    </g>
    {/* After the meal turn: a sprig with three knots */}
    <g className="settings-add" opacity={progress.meal ? 1 : 0}>
      <g transform={`translate(${cx + 88} ${cy + 58}) scale(0.4)`} stroke={seatThread.B} strokeWidth="6" strokeDasharray="9 5">
        {stitchedMotifPaths.leaf.map((d, i) => <path key={i} d={d} />)}
      </g>
      <g fill="#c98e2b" stroke="none"><circle cx={cx + 84} cy={cy + 66} r="3.4" /><circle cx={cx + 92} cy={cy + 56} r="3.4" /><circle cx={cx + 78} cy={cy + 78} r="3.4" /></g>
    </g>
  </g>;
}

// The two empty place settings and a candle, stitched on linen. Colour arrives turn by turn;
// the labels underneath say the same thing in words, so colour is never the only cue.
// With \`only\`, it draws just that seat's dish (corner and phone layouts give each seat its own side).
export function TableSettings({ progress, compact = false, only }: { progress: SeatProgress; compact?: boolean; only?: Slot }) {
  const lit = progress.A.meal && progress.B.meal && progress.A.listening && progress.B.listening;
  const status = (slot: Slot) => {
    const parts = [progress[slot].meal && "meal memory shared", progress[slot].listening && "listening shared"].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  };
  const slots: Slot[] = only ? [only] : ["A", "B"];
  return <div className={`table-settings${compact ? " compact" : ""}${only ? " single" : ""}`}>
    <svg viewBox={only ? `${centres[only] - 178} 28 356 244` : "0 0 960 300"} aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect x="0" y="28" width="960" height="244" fill="#fbf6ea" fillOpacity="0.2" />
      <path className="settings-thread" d="M0 40H960M0 260H960" stroke={lit ? "#5d7fb8" : quietThread} strokeWidth="2.4" strokeDasharray="9 6" />
      {slots.map((slot) => <Setting key={slot} slot={slot} progress={progress[slot]} />)}
      {!only && <CandleShape lit={lit} />}
    </svg>
    <div className="settings-labels">
      {slots.map((slot) => <p key={slot} className={`seat-${slot.toLowerCase()}`}>
        <span className="seat-name">{seatName(slot)}</span>
        {status(slot) && <span className="seat-progress">{status(slot)}</span>}
      </p>)}
    </div>
  </div>;
}

function CandleShape({ lit }: { lit: boolean }) {
  return <g>
      <ellipse cx="480" cy="224" rx="40" ry="10" stroke={quietThread} strokeWidth="2.8" strokeDasharray={stitch} />
      <path d="M464 220V124q16-6 32 0V220" stroke={quietThread} strokeWidth="2.8" strokeDasharray={stitch} />
      <path className="settings-thread" d="M480 118v-10" stroke={lit ? "#6b4a33" : quietThread} strokeWidth="2.4" />
      <path className="settings-thread" d="M480 64c12 15 15 26 0 40c-15-14-12-25 0-40z" stroke={lit ? "#c98e2b" : quietThread}
        fill={lit ? "#d9b452" : "none"} fillOpacity="0.45" strokeWidth="2.8" strokeDasharray="5 3" />
      <g className="settings-add" opacity={lit ? 1 : 0} stroke="#b8434e" strokeWidth="2.4" strokeDasharray="4 3">
        <path d="M480 84c5 6 5 11 0 16c-5-5-5-10 0-16z" fill="#b8434e" fillOpacity="0.35" />
        <path d="M452 66l-10-8M508 66l10-8M480 50v-12" />
      </g>
  </g>;
}

// The candle on its own, for the shared middle of the corner and phone layouts.
export function Candle({ lit }: { lit: boolean }) {
  return <svg className="candle" viewBox="420 30 120 220" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <CandleShape lit={lit} />
  </svg>;
}
