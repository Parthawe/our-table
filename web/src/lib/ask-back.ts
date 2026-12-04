import type { Slot } from "./live-types.ts";

// Build board scene 04: at Q2, once the first person has told their meal and handed the turn on, the
// listener asks them one question back before telling their own. The question shows on the first
// person's side as a small one-line caption; the glow moves back to the first person for the answer,
// which is captioned on the asker's side; then the glow returns to the asker for their own meal.
//
// This sits on top of the turn logic in facing-flow.ts rather than adding a turn to it: flow.turn
// stays with the asker the whole time, and only who is speaking (the glow, the recognizer's language,
// where captions go and whose words they are) follows the phase. With one microphone the phases are
// told apart by pauses, so they move on after 1.5 seconds of quiet, and give up if nobody speaks.

export type AskPhase = "off" | "ask" | "answer" | "done";
export type AskBack = { phase: AskPhase; asker: Slot | null; since: number; heard: boolean };
export const QUIET_MS = 1500;
export const ASK_WAIT_MS = 12_000; // no question at all: the asker goes straight to their own meal
export const ANSWER_WAIT_MS = 10_000; // no answer: the glow goes back to the asker

export const startAskBack = (): AskBack => ({ phase: "off", asker: null, since: 0, heard: false });
export const askFrom = (asker: Slot, now: number): AskBack => ({ phase: "ask", asker, since: now, heard: false });
const other = (seat: Slot): Slot => seat === "A" ? "B" : "A";

// Who is speaking now: the person answering, during the answer; otherwise whoever's turn it is.
export const speakerNow = (turn: Slot | null, state: AskBack): Slot | null =>
  state.phase === "answer" && state.asker ? other(state.asker) : state.phase === "ask" && state.asker ? state.asker : turn;

// A phrase heard from the person expected to speak in this phase.
export function heardIn(state: AskBack, speaker: Slot): AskBack {
  if (state.heard || !state.asker) return state;
  const expected = state.phase === "ask" ? state.asker : state.phase === "answer" ? other(state.asker) : null;
  return speaker === expected ? { ...state, heard: true } : state;
}

// quietFor: how long since anyone was heard and since the last spoken caption ended. voicing: a
// caption is being read aloud right now (the microphone isn't listening meanwhile).
export function askTick(state: AskBack, now: number, quietFor: number, voicing: boolean): AskBack {
  if (state.phase !== "ask" && state.phase !== "answer") return state;
  const waited = now - state.since;
  const settled = state.heard && !voicing && quietFor >= QUIET_MS;
  if (state.phase === "ask") {
    if (settled) return { ...state, phase: "answer", since: now, heard: false };
    if (!state.heard && waited >= ASK_WAIT_MS) return { ...state, phase: "done", since: now };
    return state;
  }
  if (settled || (!state.heard && waited >= ANSWER_WAIT_MS)) return { ...state, phase: "done", since: now };
  return state;
}

// The asker's words are marked as the question while the exchange is open, so a phrase still being
// translated when the answer starts keeps its small card.
export const askKind = (state: AskBack, speaker: Slot): "ask" | undefined =>
  (state.phase === "ask" || state.phase === "answer") && state.asker === speaker ? "ask" : undefined;
