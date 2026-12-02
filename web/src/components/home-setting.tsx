"use client";

import { replayComposition } from "../lib/replay";
import { SharedPlateArt, tableArt } from "./facing-setting";

// One place setting from the face-to-face table, for the home page and the 404, in Alfonssette's
// drawings: napkin and fork, the shared plate (holding the replay's authored test dish), knife and cup.
// The 404 plate is empty.
export function HomeSetting({ empty = false }: { empty?: boolean }) {
  const art = (name: string, className: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- fixed drawings
    <img className={`piece ${className}`} src={tableArt(name)} alt="" draggable={false} />);
  return <div className={empty ? "home-setting home-setting-empty" : "home-setting"} aria-hidden="true">
    {art("ot_napkin_seatA_yellow", "piece-napkin")}{art("ot_fork_seatB_yellow", "piece-fork")}
    <div className="home-setting-plate"><SharedPlateArt food={empty ? undefined : replayComposition.shapes} /></div>
    {art("ot_knife_seatB_coral", "piece-knife")}{art("ot_cup_seatB", "piece-glass")}
  </div>;
}
