"use client";

import { useEffect, useRef } from "react";
import { replayTexts, replayTiming as t } from "../lib/replay";

// Plays the demo replay by doing what a pair would do, one step at a time: Continue, Begin, typing
// each answer, Done, the reveal, naming, agreeing to leave the plate, and tapping two earlier
// dishes to read their foods. Each step waits for the one before it to show on screen.

type Turn = keyof typeof replayTexts;
export type ReplayActions = {
  toStage: (stage: "notice" | "meal_a" | "listening_a" | "reveal" | "naming") => void;
  type: (turn: Turn, text: string) => void;
  done: (turn: Turn, text: string) => void;
  openDetail: (id: string | null) => void;
  name: () => void;
  agree: () => void;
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
    if (stage === "warmup") at(t.warmup, () => act().toStage("notice"));
    else if (stage === "notice") at(t.notice, () => act().toStage("meal_a"));
    else if (stage in replayTexts) {
      const turn = stage as Turn, text = replayTexts[turn];
      // Two characters per tick reads as steady speech-to-text without dragging.
      const ticks = Math.ceil(text.length / 2);
      for (let i = 1; i <= ticks; i += 1) at(t.typeStart + i * t.perChar * 2, () => act().type(turn, text.slice(0, i * 2)));
      at(t.typeStart + ticks * t.perChar * 2 + t.typedHold, () => act().done(turn, text));
    } else if (stage === "goodnews") at(t.goodnews, () => act().toStage("listening_a"));
    else if (stage === "waiting" && extra === "ready") at(t.waitingHold, () => act().toStage("reveal"));
    else if (stage === "reveal") {
      at(t.reveal, () => act().openDetail("crisp-fish"));
      at(t.reveal + t.noteOpen, () => act().openDetail(null));
      at(t.reveal + t.noteOpen + 1500, () => act().toStage("naming"));
    } else if (stage === "naming") at(t.naming, () => act().name());
    else if (stage === "complete" && extra === "undecided") at(t.shareQuestion, () => act().agree());
    else if (stage === "complete" && extra === "saved") {
      // Tap two earlier dishes to read their foods, as a pair would. The second starts under a mat and slides out.
      const tap = (index: number) => document.querySelectorAll<HTMLButtonElement>(".earlier-feed .feed-dish")[index]?.click();
      at(t.trayFirst, () => tap(1));
      at(t.trayFirst + t.traySecond, () => tap(3));
      at(t.trayFirst + t.traySecond + t.close, () => latest.current.onFinished());
    }
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [active, step]);
}
