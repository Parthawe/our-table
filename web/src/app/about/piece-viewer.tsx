"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { art, pieceById, pieceIndex, PIECES, type Piece as PieceData } from "./pieces";

// Tap any drawing on /about to see it larger. One native <dialog> for the whole page: Escape closes
// it, focus stays inside it, and Back / Next (or a sideways swipe) step through every drawing in the page's order.

const OpenPiece = createContext<(id: string) => void>(() => {});

const NoteWriting = ({ piece }: { piece: PieceData }) => piece.note ? <span className={piece.note.light ? "about-note-text is-light" : "about-note-text"}>{piece.note.text}</span> : null;

export function PieceViewer({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const open = useCallback((id: string) => setIndex(pieceIndex(id)), []);
  const step = useCallback((by: number) => setIndex((at) => (at === null ? at : (at + by + PIECES.length) % PIECES.length)), []);

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (index !== null && !box.open) box.showModal();
    if (index === null && box.open) box.close();
  }, [index]);

  // On a touch screen, a sideways swipe across the drawing steps to the next or previous one.
  const swipe = useRef<{ x: number; y: number } | null>(null);

  const piece = index === null ? null : PIECES[index];
  return <OpenPiece.Provider value={open}>
    {children}
    <dialog ref={dialog} className="about-viewer" aria-label={piece ? piece.title : "A drawing"}
      onClose={() => setIndex(null)}
      onClick={(event) => { if (event.target === event.currentTarget) setIndex(null); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(1);
        if (event.key === "ArrowLeft") step(-1);
      }}>
      {piece && <figure className="about-viewer-figure"
        onPointerDown={(event) => { swipe.current = event.pointerType === "mouse" ? null : { x: event.clientX, y: event.clientY }; }}
        onPointerCancel={() => { swipe.current = null; }}
        onPointerUp={(event) => {
          const start = swipe.current;
          swipe.current = null;
          if (!start) return;
          const dx = event.clientX - start.x, dy = event.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
        }}>
        <div className={piece.note ? "about-viewer-art is-note" : "about-viewer-art"}
          style={{ aspectRatio: `${piece.w} / ${piece.h}`, "--wide": piece.w / piece.h } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawings, shown at their own size */}
          <img src={art(piece.file)} alt="" draggable={false} />
          <NoteWriting piece={piece} />
        </div>
        <figcaption>
          <span className="about-viewer-title">{piece.title}</span>
          <span className="about-viewer-line">{piece.line}</span>
        </figcaption>
      </figure>}
      <div className="about-viewer-controls">
        <button type="button" onClick={() => step(-1)}>Back</button>
        <span className="about-viewer-count" aria-live="polite">{index === null ? "" : `${index + 1} of ${PIECES.length}`}</span>
        <button type="button" onClick={() => step(1)}>Next</button>
        <button type="button" className="about-viewer-close" onClick={() => setIndex(null)} autoFocus>Close</button>
      </div>
    </dialog>
  </OpenPiece.Provider>;
}

// A place setting that lays itself, piece by piece, when it first comes into view (about.css). Before
// the script runs, and with reduced motion, the pieces simply sit there.
export function LaidStage({ children }: { children: React.ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"still" | "waiting" | "laid">("still");
  useEffect(() => {
    const box = stage.current;
    if (!box || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setState("laid"); watch.disconnect(); } else setState((now) => (now === "still" ? "waiting" : now));
    }, { threshold: 0.35 });
    watch.observe(box);
    return () => watch.disconnect();
  }, []);
  return <div ref={stage} className={state === "still" ? "about-stage" : `about-stage is-${state}`}>{children}</div>;
}

// One drawing as a button. --i staggers the pieces as a setting is laid; the box keeps the file's shape.
export function Piece({ id, className = "", i = 0, eager = false }: { id: string; className?: string; i?: number; eager?: boolean }) {
  const open = useContext(OpenPiece);
  const piece = pieceById(id);
  return <button type="button" className={`about-piece ${piece.note ? "is-note " : ""}${className}`}
    style={{ "--i": i, aspectRatio: `${piece.w} / ${piece.h}` } as React.CSSProperties}
    aria-label={`${piece.title}. See it larger`} onClick={() => open(id)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawings, laid out by percentage */}
    <img src={art(piece.file)} alt="" draggable={false} loading={eager ? "eager" : "lazy"} />
    <NoteWriting piece={piece} />
  </button>;
}
