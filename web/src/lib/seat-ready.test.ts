import test from "node:test";
import assert from "node:assert/strict";
import { noTaps, tapSeat, tappedFor } from "./seat-ready.ts";

test("a shared step runs only once both seats have tapped", () => {
  const first = tapSeat(noTaps, "warmup", "A");
  assert.equal(first.both, false);
  assert.deepEqual(tappedFor(first.taps, "warmup"), { A: true, B: false });
  const again = tapSeat(first.taps, "warmup", "A");
  assert.equal(again.both, false, "the same seat tapping twice isn't both");
  const second = tapSeat(again.taps, "warmup", "B");
  assert.equal(second.both, true);
  assert.deepEqual(second.taps, noTaps, "taps clear once the step runs");
});

test("a tap on one step never counts towards another", () => {
  const onNotice = tapSeat(noTaps, "notice", "A").taps;
  assert.deepEqual(tappedFor(onNotice, "goodnews"), { A: false, B: false });
  const other = tapSeat(onNotice, "goodnews", "B");
  assert.equal(other.both, false);
  assert.deepEqual(tappedFor(other.taps, "goodnews"), { A: false, B: true });
});
