"use client";

import { useEffect, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { MomaWork, PlateShape, SavedPlate, Slot } from "../lib/live-types";
import { momaImage, workKind } from "../lib/moma-media";
import { tableArt } from "./facing-setting";
import { SymbolDoodle } from "./symbol-doodle";
import { FinishPlates, type ShelfOurs } from "./finish-plates";
import "./finish-explore.css";

// The end of the encounter, from the team's build board (scenes 11 and 12), laid out on the board's own
// 1440 × 900 stage and scaled as one piece to fit the screen, so nothing changes size against anything
// else. The screen lies flat: Seat A at the left edge, Seat B at the right; everything that faces a
// person is turned toward them. Standing tall, the whole stage turns so A is at the top.
//
// Scene 11, Explore: one off-white placemat at the centre, the dish on it, the symbols of the
// conversation scattered around it; on each person's side, facing them, the dish's name and the
// artworks lying in their frames. Tap the dish, its rim, a symbol or an artwork for its card, which
// opens on the side of whoever tapped, facing them. Tap anywhere else to close it.
//
// Scene 12, after both keep the plate: the plates from the other pairs, read from one side, under a
// wooden banner (finish-plates.tsx).

export type ExploreSymbol = { seat: Slot; word: string; d?: string; art?: string };
export type ExploreTexts = { meal: Record<Slot, string>; news: Record<Slot, string>; kept: Record<Slot, string> };

const W = 1440, H = 900, CX = 720, CY = 450;
const SEATS: Slot[] = ["A", "B"];
const RED = "#C8462D", BLUE = "#2C55B5";
const seatColour = (seat: Slot) => seat === "A" ? RED : BLUE;
const face = (seat: Slot | null) => seat === "A" ? 90 : seat === "B" ? -90 : 0;

// Where the conversation's symbols lie on the final mat (board, scene 11): A's story on A's half.
const SYMBOL_SPOTS: Record<Slot, [number, number, number][]> = {
  A: [[500, 310, -12], [520, 590, 8], [485, 450, 5], [585, 290, -6], [590, 610, 14]],
  B: [[940, 310, 10], [920, 595, -8], [955, 450, 20], [860, 290, -10], [850, 610, 6]],
};

// The sample plates painted for the last scene, by the dish's name.
const PAINTED_PLATES: Record<string, string> = {
  "two kitchen dal": "ot_plate_other_01_two-kitchen-dal", "balcony dumplings": "ot_plate_other_02_balcony-dumplings",
  "early bus breakfast": "ot_plate_other_03_early-bus-breakfast", "late stove roti": "ot_plate_other_04_late-stove-roti",
  "train birthday": "ot_plate_other_05_train-birthday", "long walk soup": "ot_plate_other_06_long-walk-soup",
  "night market garden": "ot_plate_other_07_night-market-garden", "sunday sancocho": "ot_plate_other_08_sunday-sancocho",
  "rooftop rice": "ot_plate_other_09_rooftop-rice", "grandma's plantains": "ot_plate_other_10_grandmas-plantains",
  "midnight chai": "ot_plate_other_11_midnight-chai",
};
export const paintedPlate = (name?: string) => name ? PAINTED_PLATES[name.trim().toLowerCase()] ?? null : null;

type Card =
  | { kind: "dish" } | { kind: "rim" } | { kind: "symbol"; symbol: ExploreSymbol } | { kind: "work"; work: MomaWork };

// A box centred at (cx, cy) on the stage, turned to face a seat (or upright).
function Faced({ seat, cx, cy, w, h, className = "", style, children }: {
  seat: Slot | null; cx: number; cy: number; w: number; h: number; className?: string; style?: CSSProperties; children: React.ReactNode;
}) {
  return <div className={`fx ${className}`.trim()} style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h, rotate: `${face(seat)}deg`, ...style }}>{children}</div>;
}

function Framed({ work, width, tilt = 0 }: { work: MomaWork; width: number; tilt?: number }) {
  const image = momaImage(work.thumbnail);
  const height = width * 1.2;
  const inset = width * 0.112;
  return <div className="fx-frame" style={{ width, height, rotate: `${tilt}deg` }}>
    <div className="fx-frame-art" style={{ inset }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- MoMA's own image host */}
      {image ? <img src={image} alt={`${work.title} by ${work.artist}`} /> : <span>{work.title}</span>}
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element -- the table's painted frame */}
    <img className="fx-frame-wood" src={tableArt("ot_shared_frame-vertical_brown")} alt="" draggable={false} />
  </div>;
}

const lineWith = (text: string, word: string) => {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const stem = word.toLowerCase().replace(/(es|s)$/, "");
  return sentences.find((sentence) => sentence.toLowerCase().includes(stem))?.trim() ?? "";
};

export function FinishExplore(props: {
  phase: "explore" | "plates";
  layout: "side" | "tall" | "stacked";
  dish: { shapes: PlateShape[]; components: { label: string; source_slot: Slot }[]; origins: { slot: Slot; summary: string }[]; combination_explanation: string } | null;
  name: string;
  ingredients: string;
  symbols: ExploreSymbol[];
  texts: ExploreTexts;
  works: MomaWork[];
  plates: SavedPlate[];
  lastKept: string | null;
  rimHue: (id: string) => number;
  storedWorkFor: (plate: SavedPlate) => MomaWork | null;
  keptId?: string;
  onFocusChange?: (focusing: boolean) => void;
  countdown?: React.ReactNode;
  shelf?: ShelfOurs;
}) {
  const { phase, layout, dish, name, ingredients, symbols, texts, works, plates, lastKept, rimHue, onFocusChange, countdown, shelf } = props;
  const [cards, setCards] = useState<Record<Slot, Card | null>>({ A: null, B: null });
  const [focus, setFocus] = useState<{ plate: SavedPlate; seat: Slot } | null>(null);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const measure = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  // The table's one shared plate sits under the centre; it steps aside while another pair's plate is open.
  useEffect(() => { onFocusChange?.(!!focus); }, [focus, onFocusChange]);
  useEffect(() => () => onFocusChange?.(false), [onFocusChange]);
  // Cards close by themselves after a while, so the next pair never finds one open.
  useEffect(() => {
    if (!cards.A && !cards.B && !focus) return;
    const timer = window.setTimeout(() => { setCards({ A: null, B: null }); setFocus(null); }, 25_000);
    return () => window.clearTimeout(timer);
  }, [cards, focus]);

  const tall = layout === "tall";
  const scale = tall ? Math.min(viewport.w / H, viewport.h / W) : Math.min(viewport.w / W, viewport.h / H);
  // Who tapped: the half of the screen nearest them.
  const tapper = (event: ReactPointerEvent | React.MouseEvent): Slot => tall
    ? (event.clientY < viewport.h / 2 ? "A" : "B")
    : (event.clientX < viewport.w / 2 ? "A" : "B");
  const open = (card: Card) => (event: React.MouseEvent) => {
    event.stopPropagation();
    const seat = tapper(event);
    setCards((current) => ({ ...current, [seat]: card }));
  };
  const closeAll = () => { setCards({ A: null, B: null }); setFocus(null); };

  const foodsBy = (seat: Slot) => dish?.components.filter((item) => item.source_slot === seat).map((item) => item.label).join(", ") ?? "";
  // Each work lies on one side only, alternating, so nothing on the table appears twice.
  const artworksFor = (seat: Slot) => works.slice(0, 4).filter((_, i) => (i % 2 === 0) === (seat === "A"));

  const cardBody = (seat: Slot, card: Card) => {
    if (card.kind === "dish") return <>
      <small>The dish · {name || "your dish"}</small>
      {SEATS.map((s) => foodsBy(s) && <p key={s} style={{ color: seatColour(s) }}>{foodsBy(s)} <span className="fx-from">from {s === seat ? "your" : "their"} story</span></p>)}
      {dish?.combination_explanation && <p className="fx-quiet">{dish.combination_explanation}</p>}
    </>;
    if (card.kind === "rim") return <>
      <small>What each of you kept</small>
      {SEATS.map((s) => <p key={s} style={{ color: seatColour(s) }}>{texts.kept[s] ? `“${texts.kept[s]}”` : s === seat ? "You listened." : "They listened."}</p>)}
    </>;
    if (card.kind === "symbol") {
      const said = lineWith(`${texts.meal[card.symbol.seat]} ${texts.news[card.symbol.seat]}`, card.symbol.word);
      const other: Slot = card.symbol.seat === "A" ? "B" : "A";
      return <>
        <small>{card.symbol.word} · from {card.symbol.seat === seat ? "your" : "their"} story</small>
        <p style={{ color: seatColour(card.symbol.seat) }}>{said ? `“${said}”` : card.symbol.word}</p>
        {texts.kept[other] && <p className="fx-quiet">What {other === seat ? "you" : "they"} kept: “{texts.kept[other]}”</p>}
      </>;
    }
    const work = card.work;
    return <div className="fx-piece">
      <Framed work={work} width={150} tilt={seat === "A" ? -3 : 3} />
      <div className="fx-piece-words">
        <p className="fx-piece-title">{work.title}</p>
        <p className="fx-quiet">{[work.artist, work.date, work.kind || workKind(work)].filter(Boolean).join(" · ")}</p>
        {work.connection && <p className="fx-piece-line">{work.connection}</p>}
        <svg className="fx-arrows" viewBox="0 0 200 60" aria-hidden="true">
          <path d="M4 8 Q60 -6 120 18" stroke={RED} /><path d="M4 50 Q70 64 120 40" stroke={BLUE} />
        </svg>
        {dish && SEATS.map((s) => <p key={s} className="fx-piece-story" style={{ color: seatColour(s) }}>{dish.origins.find((o) => o.slot === s)?.summary}</p>)}
      </div>
    </div>;
  };

  // ---- Scene 11 -------------------------------------------------------------------------------
  const explore = <>
    {/* eslint-disable-next-line @next/next/no-img-element -- the final placemat */}
    <img className="fx-mat" src={tableArt("ot_placemat_final_offwhite")} alt="" style={{ left: CX - 290, top: CY - 195, width: 580, height: 390 }} draggable={false} />
    {SEATS.flatMap((seat) => symbols.filter((symbol) => symbol.seat === seat).slice(0, 5).map((symbol, i) => {
      const [x, y, tilt] = SYMBOL_SPOTS[seat][i];
      return <button key={`${seat}-${symbol.word}`} type="button" className="fx-symbol" style={{ left: x - 42, top: y - 42, rotate: `${tilt}deg` }}
        aria-label={`${symbol.word}, from seat ${seat}'s story`} onClick={open({ kind: "symbol", symbol })}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the painted symbols */}
        {symbol.art ? <img src={tableArt(symbol.art)} alt="" draggable={false} /> : symbol.d ? <SymbolDoodle d={symbol.d} seat={symbol.seat} label={symbol.word} /> : null}
      </button>;
    }))}
    {/* The dish itself is the table's one shared plate, drawn underneath at this exact spot; these are
        only the places to tap on it. */}
    {dish && <div className="fx-dish" style={{ left: CX - 160, top: CY - 160 }} role="group" aria-label={`${name || "Your dish"}: ${dish.components.map((item) => item.label).join(", ")}`}>
      <button type="button" className="fx-rim" aria-label="What each of you kept" onClick={open({ kind: "rim" })} />
      <button type="button" className="fx-centre" aria-label="What's on the plate" onClick={open({ kind: "dish" })} />
    </div>}
    {/* Each column sits toward one end of its edge; the keep note waits at the other end. */}
    {SEATS.map((seat) => <Faced key={seat} seat={seat} cx={seat === "A" ? 215 : 1225} cy={seat === "A" ? 390 : 510} w={640} h={330} className="fx-column">
      {cards[seat]?.kind === "work" ? null : <>
        <div className="fx-name"><span>{name || "Your dish"}</span><small>{ingredients}</small></div>
        <div className="fx-works">
          {artworksFor(seat).map((work, i) => <button key={work.objectNumber} type="button" className="fx-quiet-work" onClick={open({ kind: "work", work })}
            aria-label={`${work.title}: open its link to your stories`}>
            <Framed work={work} width={170} tilt={[-3, 2, -2][i]} />
            <span>{work.title}</span>
          </button>)}
        </div>
      </>}
    </Faced>)}
    {SEATS.map((seat) => {
      const card = cards[seat];
      if (!card) return null;
      const wide = card.kind === "work";
      return <Faced key={`card-${seat}`} seat={seat} cx={wide ? (seat === "A" ? 215 : 1225) : seat === "A" ? 340 : 1100} cy={wide ? (seat === "A" ? 390 : 510) : CY} w={wide ? 640 : 420} h={wide ? 330 : 200}
        className={`fx-card${wide ? " is-work" : ""}`}>
        <div role="dialog" aria-label="More about this" onClick={(event) => event.stopPropagation()}>{cardBody(seat, card)}</div>
      </Faced>;
    })}
  </>;

  // ---- Scene 12 (finish-plates.tsx): read from one side, so it has its own upright stage. --------
  if (phase === "plates") return <div className="finish-explore" onClick={closeAll}>
    <FinishPlates plates={plates} tall={tall} viewport={viewport} dish={dish} name={name} symbols={symbols} texts={texts}
      rimHue={rimHue} lastKept={lastKept} shelf={shelf ?? { painted: false, who: "A pair at this table", replay: false }} countdown={countdown} />
  </div>;

  return <div className="finish-explore" onClick={closeAll}>
    <div className={`fx-stage${tall ? " is-tall" : ""}`} style={{ width: W, height: H, scale: String(scale), rotate: tall ? "90deg" : "0deg" } as CSSProperties}>
      {explore}
    </div>
  </div>;
}
