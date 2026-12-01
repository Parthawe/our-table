"use client";

import { useEffect, useRef } from "react";
import { replayTexts, replayTiming as t } from "../lib/replay";

// Plays the demo replay by doing what a pair would do, one step at a time: Continue, Begin, typing
// each answer, Done, the reveal, naming, agreeing to leave the plate, tapping two earlier
// dishes to read their foods, and Finish. Each step waits for the one before it to show on screen. Every shared
// step takes a tap from each seat (D33): the left seat taps, then the right seat a moment later.

type Turn = keyof typeof replayTexts;
export type ReplayActions = {
  type: (turn: Turn, text: string) => void;
  done: (turn: Turn, text: string) => void;
  openDetail: (id: string | null) => void;
  // Taps this seat's button for the shared step on screen.
  tap: (seat: "A" | "B") => void;
};

export function useReplayDriver(active: boolean, step: string, actions: ReplayActions, onFinished: () => void) {
  const latest = useRef({ actions, onFinished });
  useEffect(() => { latest.current = { actions, onFinished }; });

  useEffect(() => {
    if (!active) return;
    const timers: number[] = [];
    const at = (ms: number, run: () => void) => { timers.push(window.setTimeout(run, ms)); };
    // Read the actions when each timer fires, so every step sees the current state.
    const act = () => latest.current.actions;
    const [stage, extra] = step.split(":");
    // Both seats tap the shared step: left first, then right. The stage stays put between the taps.
    const both = (ms: number) => { at(ms, () => act().tap("A")); at(ms + t.secondTap, () => act().tap("B")); };
    if (stage === "warmup") both(t.warmup);
    else if (stage === "notice") both(t.notice);
    else if (stage in replayTexts) {
      const turn = stage as Turn, text = replayTexts[turn];
      // Two characters per tick reads as steady speech-to-text without dragging.
      const ticks = Math.ceil(text.length / 2);
      for (let i = 1; i <= ticks; i += 1) at(t.typeStart + i * t.perChar * 2, () => act().type(turn, text.slice(0, i * 2)));
      at(t.typeStart + ticks * t.perChar * 2 + t.typedHold, () => act().done(turn, text));
    } else if (stage === "goodnews") both(t.goodnews);
    else if (stage === "waiting" && extra === "ready") both(t.waitingHold);
    else if (stage === "reveal") {
      at(t.reveal, () => act().openDetail("crisp-fish"));
      at(t.reveal + t.noteOpen, () => act().openDetail(null));
      both(t.reveal + t.noteOpen + 1500);
    } else if (stage === "naming") both(t.naming);
    else if (stage === "complete" && extra === "undecided") both(t.shareQuestion);
    else if (stage === "complete" && extra === "saved") {
      // Tap two earlier dishes to read their foods, as a pair would. The second starts under a mat and slides out.
      const tap = (index: number) => document.querySelectorAll<HTMLButtonElement>(".earlier-feed .feed-dish")[index]?.click();
      at(t.trayFirst, () => tap(1));
      at(t.trayFirst + t.traySecond, () => tap(3));
      both(t.trayFirst + t.traySecond + t.close);
    } else if (stage === "finished") at(t.finishedHold, () => latest.current.onFinished());
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [active, step]);
}
