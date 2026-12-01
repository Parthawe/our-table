"use client";

import { replayComposition } from "../lib/replay";
import { CutleryArt, PlateArt, type SeatProgress } from "./table-settings";

// One place setting from the table, for the home page and the 404: napkin and fork, the plate, knife and spoon.
// The home plate holds the replay's authored test dish; the 404 plate is empty.
const done: SeatProgress = { A: { meal: true, listening: true }, B: { meal: true, listening: true } };
const fresh: SeatProgress = { A: { meal: false, listening: false }, B: { meal: false, listening: false } };

export function HomeSetting({ empty = false }: { empty?: boolean }) {
  return <div className={empty ? "home-setting home-setting-empty" : "home-setting"} aria-hidden="true">
    <CutleryArt slot="B" side="left" />
    <div className="home-setting-plate"><PlateArt slot="B" progress={empty ? fresh : done} food={empty ? undefined : replayComposition.shapes} /></div>
    <CutleryArt slot="B" side="right" />
  </div>;
}
