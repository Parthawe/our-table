// Earlier pairs' plates on the face-to-face table run on one belt around it: up the right margin,
// behind seat A, and down the left margin. Eight places show at rest, newest at the bottom right. Once
// a pair has finished, they can drag either margin to bring older plates round, the way the corner
// table's diagonal feed let people browse (Alfonssette liked that feed). This file holds the geometry,
// so it can be tested alone. Positions are in --u from the centre of the screen.

export const BELT_PLACES = 8;
export const BELT_STEP = 640 / 3; // distance between places along a margin: four places span ±320
const SIDE_X = 800;
const LOW_Y = 320; // the bottom place on each margin
const CROSS = BELT_PLACES / 2 - 0.5; // where a plate leaves the right margin for the left
const FADE = 0.4; // in places: plates fade out over this much travel at each end of a margin
const TURN = 60; // plates turn to face the other seat within this distance of the middle

export type BeltPlace = { x: number; y: number; angle: number; opacity: number; top: boolean };

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

// t is a plate's place on the belt: 0 is the newest place (bottom right), 7 the oldest that shows
// (bottom left). Fractions are plates in motion; outside about -0.5 to 7.5 nothing shows.
export function beltAt(t: number): BeltPlace {
  if (t < CROSS) {
    const y = LOW_Y - t * BELT_STEP;
    return { x: SIDE_X, y, angle: 90 - 90 * clamp(y / TURN, -1, 1), opacity: Math.min(clamp((t + 0.5) / FADE), clamp((CROSS - t) / FADE)), top: y < 0 };
  }
  const y = -LOW_Y + (t - BELT_PLACES / 2) * BELT_STEP;
  return { x: -SIDE_X, y, angle: 270 + 90 * clamp(y / TURN, -1, 1), opacity: Math.min(clamp((t - CROSS) / FADE), clamp((BELT_PLACES - 0.5 - t) / FADE)), top: y < 0 };
}

// How far the belt can move: far enough to bring the oldest plate into the last place.
export const beltMax = (count: number) => Math.max(0, count - BELT_PLACES);

// A drag of dy (in --u) on one margin. Down on the right margin moves plates down it, which brings
// older ones round; on the left margin plates travel the other way, so up does that.
export const dragToBelt = (dy: number, side: "left" | "right") => (side === "right" ? dy : -dy) / BELT_STEP;
