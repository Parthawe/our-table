import type { Slot } from "./live-types.ts";

// What the face-to-face table's v3 calls return (see server/table-words.ts).

// A thing from one person's story, drawn as one pen stroke in a 100 by 100 box.
export type TableSymbol = { seat: Slot; word: string; d: string };
export type Listening = { cue: string | null; symbols: TableSymbol[] };

export type TableWords = {
  messages: Record<Slot, string>; // one line on each seat's plate, to that person
  signature: string; // "Two stories. One table."
  bubble: { link: string; dish: string; why: string }; // the speech bubbles' three lines (storyboard 08b)
  ingredients: string; // under the name (storyboard 10)
};
