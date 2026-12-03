"use client";

import { noteArt, SharedPlateArt, tableArt } from "./facing-setting";

// The home page's decoration, in Alfonssette's drawings: two stories, one table. The warm seat's plate
// and the cool seat's plate sit either side, each with a question on its post-it, and the shared
// plate lies empty across both in front: the dish is what the pair make, and the replay's Dish C is
// kept as its surprise (Alfonssette, December 2).
export function HomeSetting({ empty = false }: { empty?: boolean }) {
  const art = (name: string, className: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- fixed drawings
    <img className={`piece ${className}`} src={tableArt(name)} alt="" draggable={false} />);
  const note = (seat: "A" | "B", text: string) => {
    const paper = noteArt(seat, seat === "A" ? "q2" : "q4");
    return <div className={`home-note home-note-${seat.toLowerCase()}${paper.light ? " is-light" : ""}`}
      style={{ backgroundImage: `url("${paper.src}")`, aspectRatio: paper.aspect } as React.CSSProperties}><span>{text}</span></div>;
  };
  return <div className={empty ? "home-setting home-setting-empty" : "home-setting"} aria-hidden="true">
    <div className="home-seat home-seat-a">{art("ot_plate_seatA_2-color", "piece-seat-plate")}{!empty && note("A", "A meal that reminds you of someone?")}</div>
    <div className="home-seat home-seat-b">{art("ot_plate_seatB_2-color", "piece-seat-plate")}{!empty && note("B", "One detail from their story that stayed with you?")}</div>
    <div className="home-setting-plate"><SharedPlateArt /></div>
  </div>;
}
