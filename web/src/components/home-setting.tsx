"use client";

import { useRef } from "react";
import { noteArt, SharedPlateArt, tableArt } from "./facing-setting";
import { useNoteFit } from "./note-fit";

// The home page's decoration, in Alfonssette's drawings: two stories, one table. The warm seat's plate
// and the cool seat's plate sit either side, each with a question on its post-it, and the shared
// plate lies empty across both in front: the dish is what the pair make, and the replay's Dish C is
// kept as its surprise (Alfonssette, December 2).
// Build board v44 §1.5: each post-it is its drawing at natural proportions, growing with its words.
function HomeNote({ seat, text }: { seat: "A" | "B"; text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useNoteFit(ref, text);
  const paper = noteArt(seat, seat === "A" ? "q2" : "q4");
  return <div ref={ref} className={`home-note home-note-${seat.toLowerCase()}`} style={{ color: paper.ink }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawn note */}
    <img className="note-paper" src={paper.src} alt="" draggable={false} />
    <div className="note-words"><span>{text}</span></div>
  </div>;
}

export function HomeSetting({ empty = false }: { empty?: boolean }) {
  const art = (name: string, className: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- fixed drawings
    <img className={`piece ${className}`} src={tableArt(name)} alt="" draggable={false} />);
  return <div className={empty ? "home-setting home-setting-empty" : "home-setting"} aria-hidden="true">
    <div className="home-seat home-seat-a">{art("ot_plate_seatA_2-color", "piece-seat-plate")}{!empty && <HomeNote seat="A" text="A meal that reminds you of someone?" />}</div>
    <div className="home-seat home-seat-b">{art("ot_plate_seatB_2-color", "piece-seat-plate")}{!empty && <HomeNote seat="B" text="One detail from their story that stayed with you?" />}</div>
    <div className="home-setting-plate"><SharedPlateArt /></div>
  </div>;
}
