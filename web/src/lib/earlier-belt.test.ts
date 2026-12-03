import test from "node:test";
import assert from "node:assert/strict";
import { BELT_PLACES, BELT_STEP, beltAt, beltMax, dragToBelt } from "./earlier-belt.ts";

test("the eight resting places run up the right margin and down the left, fully shown", () => {
  const places = Array.from({ length: BELT_PLACES }, (_, t) => beltAt(t));
  assert.deepEqual(places.map((place) => place.x), [800, 800, 800, 800, -800, -800, -800, -800]);
  assert.deepEqual(places.map((place) => Math.round(place.y)), [320, 107, -107, -320, -320, -107, 107, 320]);
  assert.ok(places.every((place) => place.opacity === 1));
  // Plates in the top half face seat A, the bottom half seat B.
  assert.deepEqual(places.map((place) => place.top), [false, false, true, true, true, true, false, false]);
  assert.deepEqual(places.map((place) => place.angle % 360), [0, 0, 180, 180, 180, 180, 0, 0]);
});

test("plates fade out where they leave a margin and nothing shows beyond the belt", () => {
  assert.equal(beltAt(-0.5).opacity, 0);
  assert.equal(beltAt(3.5).opacity, 0);
  assert.equal(beltAt(7.5).opacity, 0);
  assert.equal(beltAt(9).opacity, 0);
  assert.ok(beltAt(-0.3).opacity > 0 && beltAt(-0.3).opacity < 1);
});

test("a plate turns smoothly between the seats as it passes the middle", () => {
  const angles = [1.4, 1.45, 1.5, 1.55, 1.6].map((t) => beltAt(t).angle);
  for (let i = 1; i < angles.length; i += 1) assert.ok(angles[i] >= angles[i - 1]);
  assert.equal(Math.round(beltAt(1.5).angle), 90);
});

test("the belt moves only as far as the oldest plate", () => {
  assert.equal(beltMax(5), 0);
  assert.equal(beltMax(8), 0);
  assert.equal(beltMax(11), 3);
});

test("dragging down the right margin or up the left one brings older plates round", () => {
  assert.ok(dragToBelt(100, "right") > 0);
  assert.ok(dragToBelt(-100, "left") > 0);
  assert.equal(dragToBelt(BELT_STEP, "right"), 1);
});

test("in portrait the belt runs along the bottom edge, round the left end and back along the top", async () => {
  const { beltAtPortrait, dragToBeltPortrait, PORTRAIT_STEP } = await import("./earlier-belt.ts");
  const places = Array.from({ length: BELT_PLACES }, (_, t) => beltAtPortrait(t));
  assert.deepEqual(places.map((place) => place.row), [1, 1, 1, 1, -1, -1, -1, -1]);
  assert.deepEqual(places.map((place) => place.x), [220, 80, -60, -200, -200, -60, 80, 220]);
  assert.ok(places.every((place) => place.opacity === 1));
  assert.deepEqual(places.map((place) => place.angle), [0, 0, 0, 0, 180, 180, 180, 180]);
  assert.equal(beltAtPortrait(3.5).opacity, 0);
  assert.equal(dragToBeltPortrait(PORTRAIT_STEP, "bottom"), 1);
  assert.equal(dragToBeltPortrait(-PORTRAIT_STEP, "top"), 1);
});
