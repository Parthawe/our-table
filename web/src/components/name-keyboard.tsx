"use client";

import type { Slot } from "../lib/live-types";
import type { SharedName } from "../lib/facing-flow";

// Naming (storyboard frame 09): one on-screen keyboard slides in at each person's edge, and both type
// into one shared name at once. Each letter keeps its writer's colour; each person has a cursor.

const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

export type KeyAction = { type: "letter"; ch: string } | { type: "space" } | { type: "delete" } | { type: "move"; delta: number };

export function NameKeyboard({ slot, name, onKey }: { slot: Slot; name: SharedName; onKey: (slot: Slot, action: KeyAction) => void }) {
  // Words start with a capital: at the start, or after a space, at this person's cursor.
  const before = name.letters[name.cursor[slot] - 1]?.ch;
  const capital = !before || before === " ";
  const press = (action: KeyAction) => (event: React.PointerEvent<HTMLButtonElement>) => { event.preventDefault(); onKey(slot, action); };
  return <div className={`name-keyboard keyboard-${slot.toLowerCase()}`} role="group" aria-label={`Keyboard for the ${slot === "A" ? "orange" : "blue"} seat`}>
    {rows.map((row) => <div className="key-row" key={row}>
      {[...row].map((key) => {
        const ch = capital ? key : key.toLowerCase();
        return <button key={key} type="button" className="key" onPointerDown={press({ type: "letter", ch })}
          onKeyDown={(event) => { if (event.key === "Enter") onKey(slot, { type: "letter", ch }); }}>{ch}</button>;
      })}
    </div>)}
    <div className="key-row">
      <button type="button" className="key key-wide" aria-label="Move left" onPointerDown={press({ type: "move", delta: -1 })}>←</button>
      <button type="button" className="key key-space" aria-label="Space" onPointerDown={press({ type: "space" })}>space</button>
      <button type="button" className="key key-wide" aria-label="Move right" onPointerDown={press({ type: "move", delta: 1 })}>→</button>
      <button type="button" className="key key-wide" aria-label="Delete" onPointerDown={press({ type: "delete" })}>⌫</button>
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
