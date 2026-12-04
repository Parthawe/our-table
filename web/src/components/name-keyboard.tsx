"use client";

import { useState } from "react";
import type { Slot } from "../lib/live-types";
import type { SharedName } from "../lib/facing-flow";

// Naming (storyboard frame 09): one on-screen keyboard slides in at each person's edge, and both type
// into one shared name at once. Each letter keeps its writer's colour; each person has a cursor.

const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const marks = [",", ".", "'"];

export type KeyAction = { type: "letter"; ch: string } | { type: "space" } | { type: "delete" } | { type: "move"; delta: number };

// sentence: for typing a meal in a few words. Only sentences start with a capital, and a few
// punctuation keys are added.
// onDone: a Done key that does what sliding the person's naming note does (people look for a button).
// pressed: the replay shows the key it is pressing ("p", "'", "space"), as a finger would.
export function NameKeyboard({ slot, name, onKey, sentence = false, onDone, canDone = false, pressed = null }: {
  slot: Slot; name: SharedName; onKey: (slot: Slot, action: KeyAction) => void; sentence?: boolean; onDone?: () => void; canDone?: boolean; pressed?: string | null;
}) {
  const down = (key: string) => pressed !== null && pressed.toLowerCase() === key.toLowerCase() ? " is-pressed" : "";
  // A name's words start with a capital; a sentence starts with one. Judged at this person's cursor.
  const typed = name.letters.slice(0, name.cursor[slot]).map((letter) => letter.ch).join("");
  // Shift flips the next letter's case, for names inside a sentence ("Maggi") or a small word in a name.
  const [shift, setShift] = useState(false);
  const capital = (sentence ? /(^|[.!?]\s+)$/.test(typed) : !typed || typed.endsWith(" ")) !== shift;
  // A touch or click presses on pointer-down; a key focused from a physical keyboard presses on Enter or Space.
  const run = (action: KeyAction | "shift") => {
    if (action === "shift") { setShift((on) => !on); return; }
    onKey(slot, action);
    if (action.type === "letter") setShift(false);
  };
  const press = (action: KeyAction | "shift") => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => { event.preventDefault(); run(action); },
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); run(action); } },
  });
  return <div className={`name-keyboard keyboard-${slot.toLowerCase()}`} role="group" aria-label={`Keyboard for the ${slot === "A" ? "orange" : "blue"} seat`}>
    {rows.map((row) => <div className="key-row" key={row}>
      {row === "ZXCVBNM" && <button type="button" className={`key key-wide key-shift${shift ? " is-on" : ""}`} aria-label="Shift" aria-pressed={shift} {...press("shift")}>⇧</button>}
      {[...row].map((key) => {
        const ch = capital ? key : key.toLowerCase();
        return <button key={key} type="button" className={`key${down(key)}`} {...press({ type: "letter", ch })}>{ch}</button>;
      })}
      {/* A dish name can need an apostrophe too ("Pe'je Maggi"); a typed meal also gets the comma and full stop. */}
      {row === "ZXCVBNM" && (sentence ? marks : ["'"]).map((ch) => <button key={ch} type="button" className={`key${down(ch)}`} aria-label={ch === "'" ? "Apostrophe" : ch === "," ? "Comma" : "Full stop"}
        {...press({ type: "letter", ch })}>{ch}</button>)}
    </div>)}
    <div className="key-row">
      <button type="button" className="key key-wide" aria-label="Move left" {...press({ type: "move", delta: -1 })}>←</button>
      <button type="button" className={`key key-space${down("space")}`} aria-label="Space" {...press({ type: "space" })}>space</button>
      <button type="button" className="key key-wide" aria-label="Move right" {...press({ type: "move", delta: 1 })}>→</button>
      <button type="button" className="key key-wide" aria-label="Delete" {...press({ type: "delete" })}>⌫</button>
      {onDone && <button type="button" className="key key-wide key-done" disabled={!canDone} onClick={onDone}>Done</button>}
    </div>
  </div>;
}

// The shared name, letters in their writers' colours, with both cursors.
export function NameLine({ name, placeholder }: { name: SharedName; placeholder: string }) {
  const cursorsAt = (index: number) => (["A", "B"] as Slot[]).filter((slot) => name.cursor[slot] === index)
    .map((slot) => <span key={slot} className={`name-cursor cursor-${slot.toLowerCase()}`} aria-hidden="true" />);
  const text = name.letters.map((letter) => letter.ch).join("");
  return <div className="name-line" role="status" aria-label={text ? `The dish's name: ${text}` : placeholder}>
    {!name.letters.length && <span className="name-placeholder">{placeholder}</span>}
    {name.letters.map((letter, index) => <span key={index}>
      {cursorsAt(index)}
      <span className={`name-letter by-${letter.by.toLowerCase()}`}>{letter.ch === " " ? " " : letter.ch}</span>
    </span>)}
    {cursorsAt(name.letters.length)}
  </div>;
}
