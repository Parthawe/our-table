import type { Slot } from "./live-types";

// The writing colour for each question's paper. Each pairing was measured against the text area of
// the drawing in public/table, at the darkest and lightest 5 % of the paper there, and reaches WCAG
// AA for normal-size text (4.5:1), since the notes' writing can be under 24 px:
// - the house brown on the pale papers (A intro, q1, q2, q4, q5; B intro, q4, q5): 5.5:1 or more;
// - near-black on the mid-tone papers (A q3 coral, B q2 pink, B q3 sky blue): 4.5:1 or more,
//   5.9 to 8.3:1 at the median. The brown fell to 3.3:1 on these, and cream on the sky blue to 2.6:1;
// - cream on B's dark blue q1: 6.3:1 or more.
// The keep note reuses the q5 paper.
export const INK = { brown: "#33281f", black: "#0b0705", cream: "#fffaf0" } as const;
const black = new Set(["A:q3", "B:q2", "B:q3"]);
const cream = new Set(["B:q1"]);

export function noteInk(slot: Slot, paper: string): string {
  const key = `${slot}:${paper === "keep" ? "q5" : paper}`;
  return cream.has(key) ? INK.cream : black.has(key) ? INK.black : INK.brown;
}
