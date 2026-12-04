"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import type { CaptionLang } from "../lib/captions";
import { EXPLORE_UI, inLang, translationJobs, type ExploreDrafts, type ExploreText, type Versions } from "../lib/explore-texts";
import type { MomaWork, PlateShape, Slot } from "../lib/live-types";
import { MAX_CAPTION_CHARS } from "../lib/captions";
import { finishOrder, momaDisplayImage, workKind } from "../lib/moma-media";
import type { Translate } from "./caption-card";
import { tableArt } from "./facing-setting";
import { SymbolDoodle } from "./symbol-doodle";
import type { ExploreSymbol, ExploreTexts } from "./finish-explore";
import "./explore-scene.css";

// Scene 11, Explore (build board v44 and the instructions file §2 "11 Explore"), on the board's
// 1440 × 900 stage. One off-white placemat at the centre turned portrait (560 × 800), the dish on it
// (the table's one shared plate, drawn underneath; here only the places to tap), the ten symbols at the
// board's spots, and on each person's side, facing them, the dish's name and the artworks in their
// frames, title only. Nothing explains itself until someone taps. Every card opens on the tapper's side,
// facing them, in that seat's language; one card per side; the other side is never affected.

export type ExploreCard = { kind: "dish" } | { kind: "rim" } | { kind: "symbol"; index: number } | { kind: "work"; index: number };

const CX = 720, CY = 450;
const SEATS: Slot[] = ["A", "B"];
const RED = "#C8462D", BLUE = "#2C55B5";
// A phone held upright between two people (facing-table.css, "On a phone"). There the scene is drawn
// small, so a card someone opens shows full size in their own half of the screen instead (phoneCard).
const PHONE = "(max-width: 600px) and (orientation: portrait)";
const onResize = (change: () => void) => { window.addEventListener("resize", change); return () => window.removeEventListener("resize", change); };
const isPhone = () => window.matchMedia(PHONE).matches;
const seatColour = (seat: Slot) => seat === "A" ? RED : BLUE;
const face = (seat: Slot) => seat === "A" ? 90 : -90;

// The board's symbol spots (x, y, rotation), size 92. Parth's painted symbols are Seat A's, Alfonssette's
// (`fonsi`) Seat B's. At a live table each seat's symbols take that seat's spots in order.
const SPOTS: Record<string, [number, number, number]> = {
  "ot_symbol_parth_sketchbook": [628, 198, 6], "ot_symbol_fonsi_chef-hat": [737, 166, -10], "ot_symbol_fonsi_key": [845, 232, -6],
  "ot_symbol_fonsi_microphone": [903, 353, 7], "ot_symbol_fonsi_cocoa-pod": [897, 570, 12], "ot_symbol_parth_school-bag": [818, 697, -9],
  "ot_symbol_parth_lunchbox": [703, 734, 5], "ot_symbol_parth_envelope": [595, 668, 10], "ot_symbol_parth_train-ticket": [532, 524, -8],
  "ot_symbol_fonsi_domino": [543, 330, 8],
};
const SEAT_SPOTS: Record<Slot, string[]> = {
  A: ["ot_symbol_parth_sketchbook", "ot_symbol_parth_school-bag", "ot_symbol_parth_lunchbox", "ot_symbol_parth_envelope", "ot_symbol_parth_train-ticket"],
  B: ["ot_symbol_fonsi_chef-hat", "ot_symbol_fonsi_key", "ot_symbol_fonsi_microphone", "ot_symbol_fonsi_cocoa-pod", "ot_symbol_fonsi_domino"],
};
const SYMBOL = 92;

// Each side's column: at its edge, toward one end (the keep note waits at the other end); the fact cards
// open between the column and the mat.
// Board 11: the column's centre is 215 px from each edge, 800 long and 360 deep. The board centres it at
// 450; here it sits 65 px toward one end of that edge, because the keep note (not on the board) needs the
// corner at the other end and would otherwise lie on the last frame.
const COLUMN = { A: { cx: 215, cy: 385 }, B: { cx: 1225, cy: 515 }, length: 800, depth: 360 } as const;
const FACT_CX = { A: 340, B: 1100 } as const;

// The three frames, three browns (instructions §2 scene 11), and their tilts in the quiet row.
const TONES = ["brightness(.72) saturate(.8)", "brightness(1.15) saturate(.75) hue-rotate(8deg)", "brightness(.88) saturate(1.25) hue-rotate(-10deg)"];
const TILTS = [-3, 2, -2];
// The plain frames are transparent inside; the MoMA image lies behind, its edges just under the wood.
// Measured from the files: the vertical window is 25% in from each side, 18% from the top, 21% from
// the bottom; the horizontal one 14% from each side, 18% from the top, 17% from the bottom.
const FRAMES = {
  vertical: { art: "ot_shared_frame-vertical_plain", w: 152, h: 204, inset: "16% 23% 19% 23%" },
  horizontal: { art: "ot_shared_frame-horizontal_plain", w: 200, h: 156, inset: "16% 12% 15% 12%" },
} as const;

// A drag (more than 12 px) is never a tap (instructions §1.8).
export const DRAG_PX = 12;

const lineWith = (text: string, word: string) => {
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const stem = word.toLowerCase().replace(/(es|s)$/, "");
  return sentences.find((sentence) => sentence.toLowerCase().includes(stem))?.trim() ?? "";
};

function Faced({ seat, cx, cy, w, h, className = "", lang, children }: {
  seat: Slot; cx: number; cy: number; w: number; h: number; className?: string; lang?: CaptionLang; children: React.ReactNode;
}) {
  return <div className={`fx ${className}${lang === "mr" ? " is-mr" : ""}`.trim()} lang={lang}
    style={{ left: cx - w / 2, top: cy - h / 2, width: w, height: h, rotate: `${face(seat)}deg` }}>{children}</div>;
}

// A MoMA image in a painted frame chosen by the image's own shape (vertical until the image says
// otherwise), the frame in one of three browns.
type Aspect = keyof typeof FRAMES;
function PlainFrame({ work, tone, aspect, onAspect }: { work: MomaWork; tone: number; aspect: Aspect; onAspect: (aspect: Aspect) => void }) {
  const image = momaDisplayImage(work.thumbnail);
  const frame = FRAMES[aspect];
  return <div className="fx-pframe" style={{ width: frame.w, height: frame.h }}>
    <div className="fx-pframe-art" style={{ inset: frame.inset }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- MoMA's own image host */}
      {image ? <img src={image} alt={`${work.title} by ${work.artist}`} draggable={false}
        onLoad={(event) => { const { naturalWidth: w, naturalHeight: h } = event.currentTarget; if (w && h) onAspect(w > h ? "horizontal" : "vertical"); }} />
        : <span>{work.title}</span>}
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element -- the table's painted frame */}
    <img className="fx-pframe-wood" src={tableArt(frame.art)} alt="" draggable={false} style={{ filter: TONES[tone % TONES.length] }} />
  </div>;
}

type Dish = { shapes: PlateShape[]; components: { id?: string; label: string; source_slot: Slot }[]; origins: { slot: Slot; summary: string }[]; combination_explanation: string };

export function ExploreScene(props: {
  dish: Dish | null;
  name: string;
  ingredients: string;
  symbols: ExploreSymbol[];
  texts: ExploreTexts;
  works: MomaWork[];
  langs: Record<Slot, CaptionLang>;
  translate: Translate | null;
  drafts?: ExploreDrafts;
  cards: Record<Slot, ExploreCard | null>;
  setCards: Dispatch<SetStateAction<Record<Slot, ExploreCard | null>>>;
  tapper: (event: React.PointerEvent | React.MouseEvent) => Slot;
  wasDrag: (event: React.PointerEvent | React.MouseEvent) => boolean;
  turn: number; // the stage's own rotation (90 when it stands tall), for reading a swipe
}) {
  const { dish, name, ingredients, symbols, texts, langs, translate, drafts, cards, setCards, tapper, wasDrag, turn } = props;

  // The works, art of our time first; the replay's stored works carry their links from the drafts.
  const works = useMemo(() => finishOrder(props.works.map((work) => ({ ...work, ...drafts?.works?.[work.objectNumber] }))).slice(0, 3), [props.works, drafts]);

  // The symbols on the mat: the painted ones at their own spots, a live table's in its seat's spots.
  const placed = useMemo(() => SEATS.flatMap((seat) => symbols.filter((symbol) => symbol.seat === seat).slice(0, 5)
    .map((symbol, i) => ({ symbol, spot: SPOTS[symbol.art ?? ""] ?? SPOTS[SEAT_SPOTS[seat][i]] }))), [symbols]);

  // Every text a card can show, in the language it was said or written in, with any versions known.
  const pool = useMemo(() => {
    const items: ExploreText[] = [];
    const add = (key: string, text: string, from: CaptionLang, known?: Versions) => { if (text.trim()) items.push({ key, text: text.slice(0, MAX_CAPTION_CHARS), from, known }); };
    add("ingredients", drafts?.ingredients?.en ?? ingredients, "en", drafts?.ingredients);
    for (const seat of SEATS) {
      const foods = dish?.components.filter((item) => item.source_slot === seat) ?? [];
      const mr = foods.map((item) => drafts?.foods?.[item.id ?? ""]?.mr ?? "");
      add(`foods-${seat}`, foods.map((item) => item.label).join(", "), "en", mr.every(Boolean) && mr.length ? { mr: mr.join(", ") } : undefined);
      const kept = drafts?.kept?.[seat];
      add(`kept-${seat}`, kept?.en ?? texts.kept[seat], kept ? "en" : langs[seat], kept);
    }
    placed.forEach(({ symbol }, i) => {
      const said = symbol.line?.en ?? lineWith(`${texts.meal[symbol.seat]} ${texts.news[symbol.seat]}`, symbol.word);
      add(`symbol-word-${i}`, symbol.words?.en ?? symbol.word, symbol.words ? "en" : langs[symbol.seat], symbol.words);
      add(`symbol-line-${i}`, said || "", symbol.line || !said ? "en" : langs[symbol.seat], symbol.line);
    });
    works.forEach((work) => {
      add(`work-title-${work.objectNumber}`, work.title, "en", work.mr ? { mr: work.mr.title } : undefined);
      add(`work-why-${work.objectNumber}`, work.why ?? work.connection, "en", work.mr && work.why ? { mr: work.mr.why } : undefined);
      if (work.linkA) add(`work-a-${work.objectNumber}`, work.linkA.label, "en", work.mr ? { mr: work.mr.labelA } : undefined);
      if (work.linkB) add(`work-b-${work.objectNumber}`, work.linkB.label, "en", work.mr ? { mr: work.mr.labelB } : undefined);
    });
    return new Map(items.map((item) => [item.key, item]));
  }, [dish, drafts, ingredients, langs, placed, texts, works]);

  // Both language versions before anyone taps: each missing one is translated once, as the finish opens
  // (and as a late work arrives). Nothing is asked twice; a lasting refusal stops the rest.
  const [done, setDone] = useState<Record<string, Versions>>({});
  const asked = useRef(new Set<string>());
  const stopped = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!translate || stopped.current) return;
    const jobs = translationJobs([...pool.values()], langs).filter((job) => !asked.current.has(`${job.key}>${job.to}`));
    if (!jobs.length) return;
    jobs.forEach((job) => asked.current.add(`${job.key}>${job.to}`));
    void (async () => {
      for (let i = 0; i < jobs.length && mounted.current && !stopped.current; i += 3) {
        await Promise.all(jobs.slice(i, i + 3).map(async (job) => {
          try {
            const text = (await translate(job.text, job.from, job.to)).trim();
            if (text && mounted.current) setDone((current) => ({ ...current, [job.key]: { ...current[job.key], [job.to]: text } }));
          } catch (error) {
            if ([401, 402, 403, 429, 503].includes((error as { status?: number }).status ?? 0)) stopped.current = true;
          }
        }));
      }
    })();
  }, [pool, langs, translate]);

  const say = (key: string, seat: Slot) => inLang(pool.get(key), langs[seat], done);
  const phone = useSyncExternalStore(onResize, isPhone, () => false);

  // Each work's shape, from its image once loaded, so both sides and the open piece use the same frame.
  const [aspects, setAspects] = useState<Record<string, Aspect>>({});
  const seen = (key: string) => (aspect: Aspect) => setAspects((current) => current[key] === aspect ? current : { ...current, [key]: aspect });

  const open = (card: ExploreCard) => (event: React.MouseEvent) => {
    event.stopPropagation();
    if (wasDrag(event)) return;
    const seat = tapper(event);
    setCards((current) => ({ ...current, [seat]: card }));
  };

  // Swiping an open work: left or right as the person sees it, so the swipe is read in their frame.
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);
  const swipe = (seat: Slot, index: number) => ({
    onPointerDown: (event: React.PointerEvent) => { swipeFrom.current = { x: event.clientX, y: event.clientY }; },
    onPointerUp: (event: React.PointerEvent) => {
      const from = swipeFrom.current;
      swipeFrom.current = null;
      if (!from || works.length < 2) return;
      const angle = -(face(seat) + turn) * Math.PI / 180;
      const dx = event.clientX - from.x, dy = event.clientY - from.y;
      const along = dx * Math.cos(angle) - dy * Math.sin(angle), across = dx * Math.sin(angle) + dy * Math.cos(angle);
      if (Math.abs(along) < 40 || Math.abs(along) < Math.abs(across)) return;
      const next = (index + (along < 0 ? 1 : -1) + works.length) % works.length;
      setCards((current) => ({ ...current, [seat]: { kind: "work", index: next } }));
    },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const next = (index + (event.key === "ArrowRight" ? 1 : -1) + works.length) % works.length;
      setCards((current) => ({ ...current, [seat]: { kind: "work", index: next } }));
    },
  });

  const factBody = (seat: Slot, card: ExploreCard) => {
    const ui = EXPLORE_UI[langs[seat]];
    if (card.kind === "dish") return <>
      <small>{ui.plate}</small>
      {SEATS.map((s) => say(`foods-${s}`, seat) && <p key={s} style={{ color: seatColour(s) }}>{say(`foods-${s}`, seat)} <span className="fx-from">{s === seat ? ui.yours : ui.theirs}</span></p>)}
    </>;
    if (card.kind === "rim") return <>
      <small>{ui.kept}</small>
      {SEATS.map((s) => <p key={s} style={{ color: seatColour(s) }}><span className="fx-from">{s === seat ? ui.youKept : ui.theyKept}</span> {say(`kept-${s}`, seat) ? `“${say(`kept-${s}`, seat)}”` : ui.listened}</p>)}
    </>;
    if (card.kind !== "symbol") return null;
    const symbol = placed[card.index]?.symbol;
    if (!symbol) return null;
    const line = say(`symbol-line-${card.index}`, seat);
    return <>
      <small>{say(`symbol-word-${card.index}`, seat)} · {symbol.seat === seat ? ui.yours : ui.theirs}</small>
      <p style={{ color: seatColour(symbol.seat) }}>{line ? `“${line}”` : say(`symbol-word-${card.index}`, seat)}</p>
    </>;
  };

  // The open work: the frame larger, two hand-drawn arrows from a detail in the work to a label in each
  // story's colour, and one italic line of why.
  const piece = (seat: Slot, index: number) => {
    const work = works[index];
    if (!work) return null;
    const key = work.objectNumber;
    const tone = index % TONES.length;
    const who = [work.artist, work.year ?? work.date, work.kind || workKind(work)].filter(Boolean).join(" · ");
    const aspect = aspects[key] ?? "vertical", fw = FRAMES[aspect].w, fh = FRAMES[aspect].h, lx = fw + 30;
    const arrow = (from: [number, number], to: [number, number], bend: number) =>
      `M${from[0]} ${from[1]} C${from[0] + 30} ${from[1] + bend}, ${to[0] - 50} ${to[1] + bend * 0.4}, ${to[0]} ${to[1]}`;
    const head = (to: [number, number]) => `M${to[0] - 10} ${to[1] - 7} L${to[0]} ${to[1]} L${to[0] - 11} ${to[1] + 5}`;
    const a: [number, number] = [fw * 0.5, fh * 0.36], aTo: [number, number] = [lx - 6, 18];
    const b: [number, number] = [fw * 0.42, fh * 0.66], bTo: [number, number] = [lx - 6, 118];
    return <div className="fx-piece-open" style={{ rotate: `${TILTS[index % TILTS.length]}deg` }} role="dialog" tabIndex={0}
      aria-label={`${work.title}${works.length > 1 ? `, ${index + 1} of ${works.length}; swipe for the next` : ""}`}
      onClick={(event) => event.stopPropagation()} {...swipe(seat, index)}>
      <p className="fx-piece-head"><span>{say(`work-title-${key}`, seat)}</span> <small>{who}</small></p>
      <div className="fx-piece-body" style={{ width: lx + 172, minHeight: 204 }}>
        <PlainFrame work={work} tone={tone} aspect={aspect} onAspect={seen(key)} />
        {work.linkA && work.linkB && <>
          <svg className="fx-piece-arrows" width={lx} height={204} viewBox={`0 0 ${lx} 204`} aria-hidden="true">
            <circle cx={a[0]} cy={a[1]} r="5" fill={RED} /><path d={arrow(a, aTo, -26)} stroke={RED} /><path d={head(aTo)} stroke={RED} />
            <circle cx={b[0]} cy={b[1]} r="5" fill={BLUE} /><path d={arrow(b, bTo, 30)} stroke={BLUE} /><path d={head(bTo)} stroke={BLUE} />
          </svg>
          <p className="fx-piece-label" style={{ left: lx, top: 4, color: RED }}>{say(`work-a-${key}`, seat)}</p>
          <p className="fx-piece-label" style={{ left: lx, top: 104, color: BLUE }}>{say(`work-b-${key}`, seat)}</p>
        </>}
      </div>
      <p className="fx-piece-why">{say(`work-why-${key}`, seat)}</p>
    </div>;
  };

  // On a phone: the open card full size in this person's half, facing them (seat A's half is turned).
  // Tapping it closes it; a work's card can move on to the next work.
  const phoneCard = (seat: Slot, card: ExploreCard) => {
    const close = () => setCards((current) => ({ ...current, [seat]: null }));
    const at = card.kind === "work" ? card.index : 0;
    const work = card.kind === "work" ? works[at] : null;
    const body = work ? (() => {
      const key = work.objectNumber;
      const image = momaDisplayImage(work.thumbnail);
      const who = [work.artist, work.year ?? work.date, work.kind || workKind(work)].filter(Boolean).join(" · ");
      return <>
        <h3>{say(`work-title-${key}`, seat)}</h3>
        <small>{who}</small>
        {/* eslint-disable-next-line @next/next/no-img-element -- MoMA's own image */}
        {image && <img src={image} alt={`${work.title} by ${work.artist}`} />}
        {work.linkA && <p className="fx-sheet-link" style={{ color: RED }}>{say(`work-a-${key}`, seat)}</p>}
        {work.linkB && <p className="fx-sheet-link" style={{ color: BLUE }}>{say(`work-b-${key}`, seat)}</p>}
        <p className="fx-sheet-why">{say(`work-why-${key}`, seat)}</p>
        {works.length > 1 && <button type="button" className="fx-sheet-next" onClick={(event) => {
          event.stopPropagation();
          setCards((current) => ({ ...current, [seat]: { kind: "work", index: (at + 1) % works.length } }));
        }}>{EXPLORE_UI[langs[seat]].next} ›</button>}
      </>;
    })() : factBody(seat, card);
    return <div key={`sheet-${seat}`} className={`fx-sheet sheet-${seat.toLowerCase()}${langs[seat] === "mr" ? " is-mr" : ""}`} lang={langs[seat]}
      role="dialog" aria-label="More about this" onClick={close}>{body}</div>;
  };

  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- the final placemat, turned portrait */}
    <img className="fx-mat" src={tableArt("ot_placemat_final_offwhite")} alt="" style={{ left: CX - 400, top: CY - 280, width: 800, height: 560, rotate: "90deg" }} draggable={false} />
    {/* The dish itself is the table's one shared plate, drawn underneath at this exact spot (360 on the
        stage); these are only the places to tap on it, under the symbols. */}
    {dish && <div className="fx-dish" style={{ left: CX - 180, top: CY - 180, width: 360, height: 360 }} role="group" aria-label={`${name || "Your dish"}: ${dish.components.map((item) => item.label).join(", ")}`}>
      <button type="button" className="fx-rim" aria-label="What each of you kept" onClick={open({ kind: "rim" })} />
      <button type="button" className="fx-centre" aria-label="What's on the plate" onClick={open({ kind: "dish" })} />
    </div>}
    {placed.map(({ symbol, spot }, i) => {
      if (!spot) return null;
      const [x, y, tilt] = spot;
      return <button key={`${symbol.seat}-${symbol.word}-${i}`} type="button" className="fx-mat-symbol" style={{ left: x - SYMBOL / 2, top: y - SYMBOL / 2, rotate: `${tilt}deg` }}
        aria-label={`${symbol.word}, from seat ${symbol.seat}'s story`} onClick={open({ kind: "symbol", index: i })}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the painted symbols */}
        {symbol.art ? <img src={tableArt(symbol.art)} alt="" draggable={false} /> : symbol.d ? <SymbolDoodle d={symbol.d} seat={symbol.seat} label={symbol.word} /> : null}
      </button>;
    })}
    {SEATS.map((seat) => {
      const card = cards[seat];
      const ui = EXPLORE_UI[langs[seat]];
      return <Faced key={seat} seat={seat} cx={COLUMN[seat].cx} cy={COLUMN[seat].cy} w={COLUMN.length} h={COLUMN.depth} className="fx-side" lang={langs[seat]}>
        <div className="fx-namecard">
          <p className="fx-dishname">{name || ui.untitled}</p>
          {say("ingredients", seat) && <p className="fx-ingredients">{say("ingredients", seat)}</p>}
        </div>
        {card?.kind === "work" && !phone ? piece(seat, card.index) : <div className="fx-prints">
          {works.map((work, i) => <button key={work.objectNumber} type="button" className="fx-print" style={{ rotate: `${TILTS[i]}deg` }}
            aria-label={`${work.title}: open its link to your stories`} onClick={open({ kind: "work", index: i })}>
            <PlainFrame work={work} tone={i} aspect={aspects[work.objectNumber] ?? "vertical"} onAspect={seen(work.objectNumber)} />
            <span className="fx-print-title">{say(`work-title-${work.objectNumber}`, seat)}</span>
          </button>)}
        </div>}
      </Faced>;
    })}
    {SEATS.map((seat) => {
      const card = cards[seat];
      if (!card || card.kind === "work" || phone) return null;
      return <Faced key={`card-${seat}`} seat={seat} cx={FACT_CX[seat]} cy={CY} w={420} h={200} className="fx-fact" lang={langs[seat]}>
        <div role="dialog" aria-label="More about this" onClick={(event) => event.stopPropagation()}>{factBody(seat, card)}</div>
      </Faced>;
    })}
    {phone && SEATS.map((seat) => cards[seat] && createPortal(phoneCard(seat, cards[seat]!), document.body))}
  </>;
}
