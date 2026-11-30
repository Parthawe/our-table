// Seat-to-channel mapping for a two-transmitter receiver in split (stereo) mode:
// left seat (A) on channel 1 (index 0), right seat (B) on channel 2 (index 1), unless swapped.
// A mono input carries both seats on its only channel; attribution still comes from the turn.

export type Seat = "A" | "B";

export function channelFor(seat: Seat, channelCount: number, swapped: boolean) {
  if (channelCount < 2) return 0;
  const left = swapped ? 1 : 0;
  return seat === "A" ? left : 1 - left;
}

// Levels arrive per channel; return them per seat as [left seat, right seat].
export function seatLevels(channelLevels: number[], swapped: boolean): [number, number] {
  const count = channelLevels.length;
  return [channelLevels[channelFor("A", count, swapped)] ?? -Infinity, channelLevels[channelFor("B", count, swapped)] ?? -Infinity];
}

export function rmsDbfs(samples: ArrayLike<number>) {
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / Math.max(1, samples.length));
  return rms > 0 ? 20 * Math.log10(rms) : -Infinity;
}

// Meter fill from 0 to 1 across -60 dBFS to 0 dBFS.
export const meterFill = (dbfs: number) => Number.isFinite(dbfs) ? Math.max(0, Math.min(1, (dbfs + 60) / 60)) : 0;
