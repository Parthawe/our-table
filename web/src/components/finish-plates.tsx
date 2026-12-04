"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import type { PlateShape, SavedPlate, Slot } from "../lib/live-types";
import type { Keepsake } from "../lib/table-backend";
import { BOARD_CARD_SYMBOLS, REPLAY_KEPT, SYMBOL_LINES, dayOf, firstSentence, scrollRange, shelfOrder, spotFor, type ShelfItem } from "../lib/shelf";
import type { ExploreSymbol, ExploreTexts } from "./finish-explore";
import { SharedPlateArt, tableArt } from "./facing-setting";
import { SymbolDoodle } from "./symbol-doodle";
import "./finish-plates.css";

// Scene 12 of the build board (v44), "Plates from the other pairs", and 12 · tapped. Read from one side:
// the two have come round to look together, so nothing turns toward a seat. A wooden banner at the top
// centre; the plates in two loose rows around it (four standing tall), running off the right edge. A
// swipe on the cloth scrolls the plates (never the banner); a plate can be dragged anywhere; a plate
// tapped without dragging opens one upright card in the middle. Draw order: plates, names, banner.
//
// The pair's own dish is the table's one shared plate (facing-table.tsx), which has stayed at the
// centre since it was painted. Here it slides into its place in the row (the board's ninth spot) and
// shrinks to the others' size; when it's dragged or the row scrolls it goes along. This scene only
// lays an invisible handle over it, so there is never a second copy of the dish.

const WIDE = { w: 1440, h: 900 }, TALL = { w: 900, h: 1440 };
const PLATE = 250;
const DRAG_PX = 12; // more movement than this is a drag, never a tap (instructions §1.8)

export type ShelfOurs = {
  painted: boolean; // the replay's dish is the painted one
  who: string; // "Alfonssette & Parth" in the replay; nobody's name at a live table
  replay: boolean;
  keepsake?: Keepsake | null;
  sharedPlate?: RefObject<HTMLDivElement | null>;
};

type Props = {
  plates: SavedPlate[];
  tall: boolean;
  viewport: { w: number; h: number };
  dish: { shapes: PlateShape[]; combination_explanation: string } | null;
  name: string;
  symbols: ExploreSymbol[];
  texts: ExploreTexts;
  rimHue: (id: string) => number;
  lastKept: string | null;
  shelf: ShelfOurs;
  countdown?: ReactNode;
};

const lineWith = (text: string, word: string) => {
  const stem = word.toLowerCase().replace(/(es|s)$/, "");
  return text.split(/(?<=[.!?])\s+/).find((sentence) => sentence.toLowerCase().includes(stem))?.trim() ?? "";
};

export function FinishPlates({ plates, tall, viewport, dish, name, symbols, texts, rimHue, lastKept, shelf, countdown }: Props) {
  const stage = tall ? TALL : WIDE;
  // On a phone held upright the plates fill its height and run a little past the sides (the rows scroll
  // anyway), so they and their names read larger.
  const phone = tall && viewport.w <= 600 && viewport.h > viewport.w;
  const scale = phone ? Math.min(viewport.h / stage.h, 1.3 * viewport.w / stage.w) : Math.min(viewport.w / stage.w, viewport.h / stage.h);
  const items = shelfOrder(plates, dish ? { name } : null);
  const range = scrollRange(items.length, tall);

  const [scroll, setScroll] = useState(0); // stage px, 0 or less
  const [moved, setMoved] = useState<Record<string, [number, number]>>({});
  const [open, setOpen] = useState<ShelfItem | null>(null);
  const [said, setSaid] = useState<string | null>(null); // the symbol tapped on the open card
  const [moving, setMoving] = useState<string | null | false>(false); // the plate being dragged, null while scrolling
  const press = useRef<{ key: string | null; x: number; y: number; from: [number, number]; drag: boolean; id: number } | null>(null);
  const dragged = useRef(false);

  // Cards close by themselves after a while, so the next pair never finds one open.
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setOpen(null), 25_000);
    return () => window.clearTimeout(timer);
  }, [open]);

  const at = (item: ShelfItem, index: number) => {
    const [x, y, rot] = spotFor(index, tall);
    const [dx, dy] = moved[item.key] ?? [0, 0];
    return { x: x + dx + scroll, y: y + dy, rot };
  };
  const oursIndex = items.findIndex((item) => item.ours);
  const oursAt = oursIndex >= 0 ? at(items[oursIndex], oursIndex) : null;

  // The shared plate follows "ours": its offset from the screen's centre, in screen pixels.
  const sharedPlate = shelf.sharedPlate;
  useLayoutEffect(() => {
    const el = sharedPlate?.current;
    if (!el || !oursAt) return;
    el.classList.add("is-shelved");
    el.style.setProperty("--shelf-x", `${(oursAt.x - stage.w / 2) * scale}px`);
    el.style.setProperty("--shelf-y", `${(oursAt.y - stage.h / 2) * scale}px`);
    el.style.setProperty("--shelf-rot", `${oursAt.rot}deg`);
    el.style.setProperty("--shelf-size", `${PLATE * scale}px`);
    el.classList.toggle("is-moving", moving !== false);
  });
  useEffect(() => () => {
    const el = sharedPlate?.current;
    if (!el) return;
    el.classList.remove("is-shelved", "is-moving");
    for (const name of ["--shelf-x", "--shelf-y", "--shelf-rot", "--shelf-size"]) el.style.removeProperty(name);
  }, [sharedPlate]);

  // ---- Swipe, drag and tap ----------------------------------------------------------------------
  const down = (event: ReactPointerEvent, key: string | null) => {
    if (event.button !== 0 || press.current) return;
    event.stopPropagation();
    dragged.current = false;
    press.current = { key, x: event.clientX, y: event.clientY, from: key ? moved[key] ?? [0, 0] : [scroll, 0], drag: false, id: event.pointerId };
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  };
  const move = (event: ReactPointerEvent) => {
    const current = press.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (!current.drag && Math.hypot(dx, dy) <= DRAG_PX) return;
    if (!current.drag) { current.drag = true; dragged.current = true; setMoving(current.key); }
    const sx = dx / scale, sy = dy / scale;
    if (current.key) { const key = current.key; setMoved((all) => ({ ...all, [key]: [current.from[0] + sx, current.from[1] + sy] })); }
    else setScroll(Math.max(-range, Math.min(0, current.from[0] + sx)));
  };
  const up = (event: ReactPointerEvent) => {
    const current = press.current;
    if (!current || current.id !== event.pointerId) return;
    press.current = null;
    setMoving(false);
  };
  const onWheel = (event: React.WheelEvent) => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!delta) return;
    setScroll((value) => Math.max(-range, Math.min(0, value - delta / scale)));
  };
  // A click after a drag isn't a tap. Keyboard presses (Enter, Space) still open the card.
  const tap = (item: ShelfItem) => (event: React.MouseEvent) => {
    event.stopPropagation();
    if (dragged.current) { dragged.current = false; return; }
    setOpen(item); setSaid(null);
  };

  const plateArt = (item: ShelfItem, size: number) => {
    if (item.ours) return shelf.painted
      // eslint-disable-next-line @next/next/no-img-element -- the painted dish
      ? <img className="fp-plate-img" src={tableArt("ot_shared_dish-on-plate")} alt="" style={{ width: size, height: size }} draggable={false} />
      : <div className="fp-plate-img" style={{ width: size, height: size }}><SharedPlateArt food={dish?.shapes} /></div>;
    // eslint-disable-next-line @next/next/no-img-element -- the painted sample plates
    if (item.art) return <img className="fp-plate-img" src={tableArt(item.art)} alt="" style={{ width: size, height: size }} draggable={false} />;
    return <div className="fp-plate-img" style={{ width: size, height: size }}><SharedPlateArt food={item.plate?.shapes} rimHue={item.plate ? rimHue(item.plate.id) : 0} /></div>;
  };

  const box = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: x - w / 2, top: y - h / 2, width: w, height: h });

  return <div className={`fp${tall ? " is-tall" : ""}`} onPointerDown={(event) => down(event, null)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onWheel={onWheel}>
    <div className="fp-stage" style={{ width: stage.w, height: stage.h, scale: String(scale), "--fp-crop": `${Math.max(0, (stage.w * scale - viewport.w) / 2 / scale)}px` } as CSSProperties}>
      {/* The plates, then their names, then the banner, so a name is never under a plate and the banner
          is over both. The banner and the corner card stay put; the plates scroll. */}
      {items.map((item, index) => {
        const { x, y, rot } = at(item, index);
        return <button key={item.key} type="button" className={`fp-plate${item.ours ? " is-ours" : ""}${item.plate?.id && item.plate.id === lastKept ? " is-new" : ""}${moving === item.key ? " is-held" : ""}`}
          style={{ ...box(x, y, PLATE, PLATE), rotate: `${rot}deg` }} aria-label={`${item.name}: open it`}
          onPointerDown={(event) => down(event, item.key)} onClick={tap(item)}>
          {/* The pair's own dish is the shared plate under this handle; without one, it's drawn here. */}
          {item.ours && dish && shelf.sharedPlate ? null : plateArt(item, PLATE)}
        </button>;
      })}
      {items.map((item, index) => {
        const { x, y } = at(item, index);
        return <div key={`name-${item.key}`} className="fp-name" style={box(x, y + 146, 270, 54)} aria-hidden="true">
          <p>{item.name}</p>
          {item.name2 && <p className="fp-name2" lang="und">{item.name2}</p>}
        </div>;
      })}
      <div className="fp-banner" style={{ left: (stage.w - 520) / 2, top: -8 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the painted plank */}
        <img src={tableArt("ot_shared_banner-wood")} alt="" width={520} height={246} draggable={false} />
        <div className="fp-banner-words">
          <h2>Plates from the other pairs<br />who sat here</h2>
          {/* Draft, for Parth to check. */}
          <p lang="mr">इथे बसलेल्या इतर जोड्यांच्या थाळ्या</p>
        </div>
      </div>
      {/* Only once both kept it: the link to take the dish home, on a small card in the top left corner. */}
      {(shelf.keepsake || countdown) && <div className="fp-corner" onPointerDown={(event) => event.stopPropagation()}>
        {shelf.keepsake && <figure className="fp-keep">
          <svg viewBox={`-2 -2 ${shelf.keepsake.qr.size + 4} ${shelf.keepsake.qr.size + 4}`} role="img" aria-label="QR code to take your dish home on your phone" shapeRendering="crispEdges">
            <rect x="-2" y="-2" width="100%" height="100%" fill="#fff" /><path d={shelf.keepsake.qr.d} fill="#27261F" />
          </svg>
          <figcaption>Scan to take your dish home</figcaption>
        </figure>}
        {countdown && <div className="fp-next">{countdown}</div>}
      </div>}
    </div>

    {/* 12 · tapped: the table dims a little and one upright card opens in the middle. Tap outside to close. */}
    {open && <>
      <div className="fp-dim" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); setOpen(null); }} />
      <div className="fp-stage fp-card-stage" style={{ width: stage.w, height: stage.h, scale: String(scale) }}>
        <div className="fp-card" role="dialog" aria-label={open.name} style={{ left: stage.w / 2, top: stage.h / 2 }}
          onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
          {plateArt(open, 300)}
          <div className="fp-card-words">
            <h3>{open.name}{open.name2 && <span lang="und">{open.name2}</span>}</h3>
            <p className="fp-who">{whoAndWhen(open, shelf)}</p>
            <CardSymbols item={open} symbols={symbols} texts={texts} replay={shelf.replay} said={said} onSay={setSaid} />
            <CardKept item={open} dish={dish} texts={texts} replay={shelf.replay} />
          </div>
          <button type="button" className="fp-close" onClick={() => setOpen(null)}>Close</button>
        </div>
      </div>
    </>}
  </div>;
}

function whoAndWhen(item: ShelfItem, shelf: ShelfOurs) {
  if (item.ours) return `${shelf.who} · ${dayOf(new Date().toISOString())}`;
  if (item.plate) return `A pair at this table · ${dayOf(item.plate.saved_at)}`;
  return "A pair at this table";
}

// The pair's symbols in a row; tap one for the line it stands for. Only the pair at the table has
// symbols (saved plates don't keep them).
function CardSymbols({ item, symbols, texts, replay, said, onSay }: {
  item: ShelfItem; symbols: ExploreSymbol[]; texts: ExploreTexts; replay: boolean; said: string | null; onSay: (line: string | null) => void;
}) {
  if (!item.ours || !symbols.length) return null;
  const shown = replay && BOARD_CARD_SYMBOLS.every((art) => symbols.some((symbol) => symbol.art === art))
    ? BOARD_CARD_SYMBOLS.map((art) => symbols.find((symbol) => symbol.art === art)!)
    : interleave(symbols).slice(0, 3);
  const lineOf = (symbol: ExploreSymbol) => (symbol.art && SYMBOL_LINES[symbol.art])
    || lineWith(`${texts.meal[symbol.seat]} ${texts.news[symbol.seat]}`, symbol.word) || symbol.word;
  return <>
    <div className="fp-symbols">
      {shown.map((symbol) => <button key={`${symbol.seat}-${symbol.word}`} type="button" className="fp-symbol" aria-label={`${symbol.word}: what it stands for`}
        onClick={(event) => { event.stopPropagation(); const line = lineOf(symbol); onSay(said === line ? null : line); }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the painted symbols */}
        {symbol.art ? <img src={tableArt(symbol.art)} alt="" draggable={false} /> : symbol.d ? <SymbolDoodle d={symbol.d} seat={symbol.seat} label={symbol.word} /> : null}
      </button>)}
    </div>
    {said && <p className="fp-said" role="status">“{said}”</p>}
  </>;
}

const interleave = (symbols: ExploreSymbol[]) => {
  const bySeat = (seat: Slot) => symbols.filter((symbol) => symbol.seat === seat);
  const a = bySeat("A"), b = bySeat("B"), out: ExploreSymbol[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
  return out;
};

// The one line the pair kept, English first, then their second language when there is one.
function CardKept({ item, dish, texts, replay }: { item: ShelfItem; dish: Props["dish"]; texts: ExploreTexts; replay: boolean }) {
  if (item.ours && replay) return <>
    <p className="fp-kept">{REPLAY_KEPT.en[0]}<i>{REPLAY_KEPT.en[1]}</i>{REPLAY_KEPT.en[2]}</p>
    <p className="fp-kept-2" lang="mr">{REPLAY_KEPT.mr}</p>
  </>;
  if (item.ours) {
    const kept = (["A", "B"] as const).map((seat) => firstSentence(texts.kept[seat])).filter(Boolean);
    const line = [dish?.combination_explanation, kept.length ? `What they kept: ${kept.join(" ")}` : ""].filter(Boolean).join(" ");
    return line ? <p className="fp-kept">{line}</p> : null;
  }
  const plate = item.plate;
  if (!plate) return null;
  const kept = plate.traces.map((trace) => trace.text).filter(Boolean);
  const line = [plate.combination_explanation, kept.length ? `What they kept: ${kept.join(" ")}` : ""].filter(Boolean).join(" ");
  return line ? <p className="fp-kept">{line}</p> : null;
}
