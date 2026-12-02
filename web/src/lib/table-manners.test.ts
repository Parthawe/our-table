import test from "node:test";
import assert from "node:assert/strict";
import {
  MANNERS_GAP_MS, QUIET_MS, bothTalking, mayShow, noteShown, overlapStep, quietSeat, startManners, startOverlap, unkind, unkindName,
} from "./table-manners.ts";

const run = (frames: [number, number][], dt = 16) => {
  let state = startOverlap();
  let fired = 0;
  for (const [a, b] of frames) { const step = overlapStep(state, a, b, dt); state = step.state; if (step.over) fired += 1; }
  return fired;
};
const repeat = <T,>(item: T, count: number) => Array.from({ length: count }, () => item);

test("two voices at once count as talking over; one voice leaking into both microphones does not", () => {
  assert.equal(bothTalking(-25, -28), true);
  assert.equal(bothTalking(-20, -38), false); // A talking, picked up faintly by B's microphone
  assert.equal(bothTalking(-25, -60), false);
  assert.equal(bothTalking(-25, -Infinity), false);
});

test("a laugh together is fine; four seconds of both talking brings the card once", () => {
  assert.equal(run(repeat([-25, -27], 60)), 0); // about a second
  assert.equal(run(repeat([-25, -27], 260)), 1); // a bit over four seconds
  // Turn-taking with short overlaps never adds up.
  const turns = Array.from({ length: 40 }, () => [...repeat<[number, number]>([-25, -27], 30), ...repeat<[number, number]>([-25, -70], 90)]).flat();
  assert.equal(run(turns), 0);
});

test("insults, shut up and threats are unkind; swearing in a story is not", () => {
  for (const line of ["you're so stupid", "You are an idiot", "shut up", "Oh shut your mouth", "fuck you", "I'll hit you", "I hate you", "nobody cares"]) assert.equal(unkind(line), true, line);
  for (const line of ["my grandmother's dal was so fucking good", "it was a stupid bus that never came", "you would love the soup", "the kitchen was a mess"]) assert.equal(unkind(line), false, line);
});

test("a dish name with an insult or a swear can't be left on the table", () => {
  assert.equal(unkindName("Sunday Fish Maggi"), false);
  assert.equal(unkindName("Idiot Soup"), true);
  assert.equal(unkindName("Shit Rice"), true);
  assert.equal(unkindName("Classic Glass Noodles"), false); // "ass" inside a word is fine
});

test("the quiet seat is the one not heard long after the other started", () => {
  assert.equal(quietSeat({ A: true, B: false }, 1000, 1000 + QUIET_MS), "B");
  assert.equal(quietSeat({ A: true, B: false }, 1000, 1000 + QUIET_MS - 1), null);
  assert.equal(quietSeat({ A: true, B: true }, 1000, 1000 + QUIET_MS * 2), null);
  assert.equal(quietSeat({ A: false, B: false }, 0, QUIET_MS * 2), null);
});

test("each card shows at most twice a pair and never twice within a minute, except the name gate", () => {
  let log = startManners();
  assert.equal(mayShow(log, "over", 0), true);
  log = noteShown(log, "over", 0);
  assert.equal(mayShow(log, "unkind", 1000), false);
  assert.equal(mayShow(log, "over", MANNERS_GAP_MS), true);
  log = noteShown(log, "over", MANNERS_GAP_MS);
  assert.equal(mayShow(log, "over", MANNERS_GAP_MS * 3), false);
  assert.equal(mayShow(log, "name", MANNERS_GAP_MS + 1), true);
});
