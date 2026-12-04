"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import type { MomaWork, PlateShape, SavedPlate, Slot } from "../lib/live-types";
import type { CaptionLang } from "../lib/captions";
import type { ExploreDrafts, Versions } from "../lib/explore-texts";
import type { Translate } from "./caption-card";
import { DRAG_PX, ExploreScene, type ExploreCard } from "./explore-scene";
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

// words / line: the symbol's name and the line it stands for, when known ahead in both languages (the replay).
export type ExploreSymbol = { seat: Slot; word: string; d?: string; art?: string; words?: Versions & { en: string }; line?: Versions & { en: string } };
export type ExploreTexts = { meal: Record<Slot, string>; news: Record<Slot, string>; kept: Record<Slot, string> };

const W = 1440, H = 900;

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

type Card = ExploreCard;

export function FinishExplore(props: {
  phase: "explore" | "plates";
  layout: "side" | "tall" | "stacked";
  dish: { shapes: PlateShape[]; components: { id?: string; label: string; source_slot: Slot }[]; origins: { slot: Slot; summary: string }[]; combination_explanation: string } | null;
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
  // Scene 11: each seat's language, the translator for the cards (null in the replay, which carries both
  // languages in `drafts`).
  langs?: Record<Slot, CaptionLang>;
  translate?: Translate | null;
  drafts?: ExploreDrafts;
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
  // A drag is never a tap: where the last press began.
  const downAt = useRef<{ x: number; y: number } | null>(null);
  const wasDrag = (event: ReactPointerEvent | React.MouseEvent) => !!downAt.current && Math.hypot(event.clientX - downAt.current.x, event.clientY - downAt.current.y) > DRAG_PX;
  const closeAll = () => { setCards({ A: null, B: null }); setFocus(null); };
  // In Explore a tap anywhere else closes only the tapper's own card; the other side is never affected.
  const tapAway = (event: React.MouseEvent) => {
    if (phase !== "explore") return closeAll();
    if (wasDrag(event)) return;
    const seat = tapper(event);
    setCards((current) => current[seat] ? { ...current, [seat]: null } : current);
  };

  // ---- Scene 11 (explore-scene.tsx) ---------------------------------------------------------------
  const explore = <ExploreScene dish={dish} name={name} ingredients={ingredients} symbols={symbols} texts={texts} works={works}
    langs={props.langs ?? { A: "en", B: "en" }} translate={props.translate ?? null} drafts={props.drafts}
    cards={cards} setCards={setCards} tapper={tapper} wasDrag={wasDrag} turn={tall ? 90 : 0} />;

  // ---- Scene 12 (finish-plates.tsx): read from one side, so it has its own upright stage. --------
  if (phase === "plates") return <div className="finish-explore" onClick={closeAll}>
    <FinishPlates plates={plates} tall={tall} viewport={viewport} dish={dish} name={name} symbols={symbols} texts={texts}
      rimHue={rimHue} lastKept={lastKept} shelf={shelf ?? { painted: false, who: "A pair at this table", replay: false }} countdown={countdown} />
  </div>;

  return <div className="finish-explore" onClick={tapAway} onPointerDownCapture={(event) => { downAt.current = { x: event.clientX, y: event.clientY }; }}>
    <div className={`fx-stage${tall ? " is-tall" : ""}`} style={{ width: W, height: H, scale: String(scale), rotate: tall ? "90deg" : "0deg" } as CSSProperties}>
      {explore}
    </div>
  </div>;
}
