// Thread palette for the embroidered-linen table. Display only: the stored and sent
// plate data keep Claude's own colours; these helpers decide how they are stitched.
import type { Slot } from "../lib/live-types";

export type Thread = { name: string; hex: string };

// Warm threads on undyed linen. "cream" is the white-work thread for pale foods.
export const threads: Thread[] = [
  { name: "brown", hex: "#6b4a33" },
  { name: "rust", hex: "#8e3b22" },
  { name: "terracotta", hex: "#b5532f" },
  { name: "ochre", hex: "#c98e2b" },
  { name: "straw", hex: "#d9b452" },
  { name: "sage", hex: "#6f8a5b" },
  { name: "moss", hex: "#46633a" },
  { name: "cornflower", hex: "#5d7fb8" },
  { name: "rose", hex: "#b8434e" },
  { name: "cream", hex: "#f1e9d6" },
];

export const quietThread = "#857b6d";
export const seatThread: Record<Slot, string> = { A: "#a8492b", B: "#55744a" };

function toLab(hex: string): [number, number, number] {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = [channel(0), channel(1), channel(2)];
  const f = (t: number) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const threadLabs = threads.map((thread) => ({ thread, lab: toLab(thread.hex) }));
const cache = new Map<string, Thread>();

// Nearest thread by CIELAB distance, so a plate stays inside one coherent palette.
export function nearestThread(hex: string): Thread | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const key = hex.toLowerCase();
  const hit = cache.get(key);
  if (hit) return hit;
  const [l, a, b] = toLab(key);
  let best = threadLabs[0];
  let bestDistance = Infinity;
  for (const item of threadLabs) {
    const distance = (l - item.lab[0]) ** 2 + (a - item.lab[1]) ** 2 + (b - item.lab[2]) ** 2;
    if (distance < bestDistance) { best = item; bestDistance = distance; }
  }
  cache.set(key, best.thread);
  return best.thread;
}
