import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_WAIT_MS, ASK_WAIT_MS, QUIET_MS, askFrom, askKind, askTick, heardIn, speakerNow, startAskBack } from "./ask-back.ts";

test("the asking back: B asks, A answers after a pause, then the turn is B's again", () => {
  let state = askFrom("B", 0);
  assert.equal(speakerNow("B", state), "B");
  assert.equal(askKind(state, "B"), "ask");
  assert.equal(askKind(state, "A"), undefined);
  // Nothing heard yet: a pause alone doesn't move it on.
  assert.equal(askTick(state, 3000, 3000, false), state);
  state = heardIn(state, "A"); // not the asker
  assert.equal(state.heard, false);
  state = heardIn(state, "B");
  assert.equal(state.heard, true);
  // Still talking, or the caption still being read aloud: it waits.
  assert.equal(askTick(state, 4000, QUIET_MS - 1, false).phase, "ask");
  assert.equal(askTick(state, 4000, QUIET_MS, true).phase, "ask");
  state = askTick(state, 4000, QUIET_MS, false);
  assert.equal(state.phase, "answer");
  assert.equal(speakerNow("B", state), "A");
  state = heardIn(state, "A");
  state = askTick(state, 7000, QUIET_MS, false);
  assert.equal(state.phase, "done");
  assert.equal(speakerNow("B", state), "B");
  assert.equal(askKind(state, "B"), undefined);
});

test("nobody asks, or nobody answers: the exchange gives up and the turn goes on", () => {
  assert.equal(askTick(askFrom("B", 0), ASK_WAIT_MS, ASK_WAIT_MS, false).phase, "done");
  const answer = { ...askFrom("B", 0), phase: "answer" as const };
  assert.equal(askTick(answer, ANSWER_WAIT_MS - 1, 99_999, false).phase, "answer");
  assert.equal(askTick(answer, ANSWER_WAIT_MS, 99_999, false).phase, "done");
  // Off and done never change on their own.
  assert.equal(askTick(startAskBack(), 99_999, 99_999, false).phase, "off");
  assert.equal(speakerNow("A", startAskBack()), "A");
});
