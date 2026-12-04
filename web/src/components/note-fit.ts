"use client";

import { useLayoutEffect, type RefObject } from "react";

// Build board v44 §1.5: a note is its drawing at natural proportions, and its box grows with the words.
// The note's width is its minimum times --fit; the words sit in .note-words (70 % of the note's width).
// Starting from the minimum, --fit grows in small steps until the words fit that box both ways, so
// nothing is ever clipped and a short question keeps the smallest note. `also` gets the same --fit
// (the pile, so the notes under the top one are as wide as it).
const STEP = 0.04;
const MAX = 3;

export function fitNote(note: HTMLElement, also?: HTMLElement | null) {
  const box = note.querySelector<HTMLElement>(".note-words");
  const words = box?.firstElementChild as HTMLElement | null;
  if (!box || !words) return;
  let fit = 1;
  const set = (value: number) => { note.style.setProperty("--fit", value.toFixed(2)); };
  set(fit);
  // offsetHeight and scrollWidth are layout sizes, unaffected by the note's tilt or the seat's turn.
  while (fit < MAX && (words.offsetHeight > box.clientHeight + 0.5 || words.scrollWidth > box.clientWidth + 0.5)) {
    const before = box.clientWidth;
    fit += STEP;
    set(fit);
    // Where a layout fixes the note's size (a note waiting at an edge), growing changes nothing: stop
    // there at the drawing's own size instead of swelling to the maximum.
    if (box.clientWidth <= before) { fit = 1; set(fit); break; }
  }
  also?.style.setProperty("--pile-fit", fit.toFixed(2));
}

export function useNoteFit(ref: RefObject<HTMLElement | null>, text: string, alsoParent = false) {
  useLayoutEffect(() => {
    const note = ref.current;
    if (!note) return;
    const run = () => fitNote(note, alsoParent ? note.parentElement : null);
    run();
    // Again once the serif has loaded (its fallback has other widths), and when the screen changes size.
    let live = true;
    void document.fonts?.ready.then(() => { if (live) run(); });
    // And again once the table's own transitions have settled (a note can mount mid-animation, while
    // its box is still changing size, and must not keep a size measured then).
    const timers = [300, 1200, 2600].map((ms) => window.setTimeout(() => { if (live) run(); }, ms));
    window.addEventListener("resize", run);
    return () => { live = false; timers.forEach((t) => window.clearTimeout(t)); window.removeEventListener("resize", run); };
  }, [ref, text, alsoParent]);
}
