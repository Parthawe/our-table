"use client";

import { replayComposition } from "../lib/replay";
import { Fork, Glass, Knife, Napkin, SharedPlateArt } from "./facing-setting";

// One place setting from the face-to-face table, for the home page and the 404: napkin and fork, the
// finished plate (the replay's authored test dish, with its painted rim), knife and glass. The 404 plate is empty.
export function HomeSetting({ empty = false }: { empty?: boolean }) {
  return <div className={empty ? "home-setting home-setting-empty" : "home-setting"} aria-hidden="true">
    <Napkin /><Fork />
    <div className="home-setting-plate"><SharedPlateArt food={empty ? undefined : replayComposition.shapes} bleed={false} rim={!empty} /></div>
    <Knife /><Glass />
  </div>;
}
