import { useState } from "react";

// D33: every shared step needs a tap from each person. Each seat taps its own button; the step runs
// once both have. Taps belong to one step, so a tap on an earlier step never counts towards a later one.

export type Seat = "A" | "B";
export type SeatTaps = { step: string | null; seats: Record<Seat, boolean> };

export const noTaps: SeatTaps = { step: null, seats: { A: false, B: false } };

// The taps after `seat` taps `step`, and whether that completes the step (both seats have tapped).
export function tapSeat(current: SeatTaps, step: string, seat: Seat): { taps: SeatTaps; both: boolean } {
  const seats = { ...(current.step === step ? current.seats : noTaps.seats), [seat]: true };
  return seats.A && seats.B ? { taps: noTaps, both: true } : { taps: { step, seats }, both: false };
}

export function tappedFor(current: SeatTaps, step: string): Record<Seat, boolean> {
  return current.step === step ? current.seats : noTaps.seats;
}

// Each tap is its own touch, and React redraws between them, so the second tap sees the first.
export function useSeatReady() {
  const [taps, setTaps] = useState(noTaps);
  return {
    tapped: (step: string) => tappedFor(taps, step),
    tap: (step: string, seat: Seat, onBoth: () => void) => {
      const { taps: next, both } = tapSeat(taps, step, seat);
      setTaps(next);
      if (both) onBoth();
    },
    clear: () => setTaps(noTaps),
  };
}
