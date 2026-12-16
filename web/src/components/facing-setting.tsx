import { useId } from "react";
import type { PlateShape, Slot } from "../lib/live-types";
import type { NoteKey } from "../lib/facing-flow";
import { noteInk } from "../lib/note-ink";
import { PaintFilters, PaintedFood } from "./painted-food";

// The face-to-face table's drawings, by Alfonssette (coloured pencil, December 2, 2026): a placemat,
// a plate (coloured from the start), a glow ring, napkin, fork, knife and cup for each seat,
// a post-it for each question, and the shared plate, name line and picture frames. Every seat file is
// drawn upright; the table turns seat A's half to face the person at the top. Files: public/table.

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const tableArt = (name: string) => `${base}/table/${name}.webp`;

// Seat A writes in coral, seat B in cobalt (storyboard 09).
export const seatColour: Record<Slot, { main: string; dark: string; tint: string }> = {
  A: { main: "#e8604f", dark: "#a8402f", tint: "#fbe1d6" },
  B: { main: "#2c55b5", dark: "#1f3d86", tint: "#dfe6f6" },
};

// The napkins are swapped on purpose (storyboard v3): the cool green one on A's warm mat, the warm
// yellow one on B's cool mat.
// The white plates (ot_plate_seat*_1-white) stay in public/table but are not used (build board v44 §1.1).
const seatFiles: Record<Slot, Record<"placemat" | "colour" | "glow" | "napkin" | "fork" | "knife" | "cup" | "arrow", string>> = {
  A: {
    placemat: "ot_placemat_seatA_warm", colour: "ot_plate_seatA_2-color", glow: "ot_glow_seatA_warm",
    napkin: "ot_napkin_seatB_green", fork: "ot_fork_seatA_turquoise", knife: "ot_knife_seatA_green", cup: "ot_cup_seatA", arrow: "ot_note_arrow_seatA",
  },
  B: {
    placemat: "ot_placemat_seatB_cool", colour: "ot_plate_seatB_2-color", glow: "ot_glow_seatB_cool",
    napkin: "ot_napkin_seatA_yellow", fork: "ot_fork_seatB_yellow", knife: "ot_knife_seatB_coral", cup: "ot_cup_seatB", arrow: "ot_note_arrow_seatB",
  },
};
export const arrowArt = (slot: Slot) => tableArt(seatFiles[slot].arrow);

// Each question has its own drawn note. The keep note reuses the naming note's paper.
const noteNumber: Record<NoteKey, string> = { intro: "0-instruction", q1: "1-q1", q2: "2-q2", q3: "3-q3", q4: "4-q4", q5: "5-q5", keep: "5-q5" };
// Width over height of each drawing, so the paper keeps its shape. Seat A's instruction and Q5 notes
// were trimmed of scan leftovers below the paper (Dec 16), so they are a little shorter.
const noteAspect: Record<Slot, Record<Exclude<NoteKey, "keep">, number>> = {
  A: { intro: 277 / 234, q1: 267 / 223, q2: 266 / 216, q3: 294 / 255, q4: 284 / 257, q5: 269 / 229 },
  B: { intro: 229 / 221, q1: 257 / 247, q2: 224 / 223, q3: 252 / 247, q4: 241 / 225, q5: 228 / 223 },
};
// Each paper has its own writing colour, chosen to pass WCAG AA on it (lib/note-ink.ts).
export function noteArt(slot: Slot, key: NoteKey) {
  const shape = key === "keep" ? "q5" : key;
  return { src: tableArt(`ot_note_seat${slot}_${noteNumber[key]}`), aspect: noteAspect[slot][shape], ink: noteInk(slot, shape) };
}

// One seat's place setting, laid out as in Alfonssette's storyboard: a 3:2 stage per half of the
// table, every piece placed in percentages of it. The plate holds the note pile (children).
export function SeatStage({ slot, glowing, children }: { slot: Slot; glowing: boolean; children?: React.ReactNode }) {
  const file = seatFiles[slot];
  const art = (name: string, className: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- fixed drawings, laid out by percentage
    <img className={`art ${className}`} src={tableArt(name)} alt="" draggable={false} />);
  return <div className="seat-stage">
    {art(file.placemat, "art-placemat")}
    <div className={`art-glow${glowing ? " is-on" : ""}`}>{art(file.glow, "art-glow-ring")}</div>
    <div className="seat-plate">
      {art(file.colour, "plate-colour-art")}
      {children}
    </div>
    <div className="setting-left">{art(file.napkin, "art-napkin")}{art(file.fork, "art-fork")}</div>
    <div className="setting-right">{art(file.knife, "art-knife")}{art(file.cup, "art-cup")}</div>
  </div>;
}

const useSvgId = () => useId().replace(/:/g, "");

// The shared plate (storyboard 08–10): Alfonssette's rim with both seats' flowers, and Claude's dish
// painted in its white centre. An SVG, so the phone keepsake carries the rim with the dish.
// animate: the dish paints in, one food after another (the table's own plate; not the ring or home).
// rimHue: turns the rim's colours (degrees), so the earlier plates in the ring are told apart at a
// glance. painted: Alfonssette's own painted dish (storyboard frame 10) in place of the food library,
// for the sample.
export function SharedPlateArt({ food, label, animate = false, rimHue = 0, painted = false }: {
  food?: PlateShape[]; label?: string; animate?: boolean; rimHue?: number; painted?: boolean;
}) {
  const id = useSvgId();
  if (painted) return <svg className="piece piece-shared piece-painted" viewBox="0 0 400 400" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    <image href={tableArt("ot_shared_dish-on-plate")} x="0" y="0" width="400" height="400" />
  </svg>;
  return <svg className="piece piece-shared" viewBox="0 0 400 400" {...(food && label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    <PaintFilters id={`${id}-food`} />
    <image href={tableArt("ot_shared_plate")} x="0" y="0" width="400" height="400" style={rimHue ? { filter: `hue-rotate(${rimHue}deg)` } : undefined} />
    {/* The food library draws inside a 150-unit circle; at 0.88 it reaches 132, just inside the drawn rim (133). */}
    {food && <g className="shared-food" transform="translate(200 200) scale(0.88) translate(-200 -200)"><PaintedFood shapes={food} id={`${id}-food`} animate={animate} /></g>}
  </svg>;
}

// The picture frame for the matched MoMA work: the brown frames (storyboard v3), landscape or portrait
// by the work's shape. The opening is where the drawing's hole is, in fractions of the frame
// (measured from the files). The bronze frames are spares.
export const frames = {
  landscape: { file: "ot_shared_frame-horizontal_brown", aspect: 652 / 603, hole: { left: 0.183, top: 0.219, right: 0.199, bottom: 0.245 } },
  portrait: { file: "ot_shared_frame-vertical_brown", aspect: 557 / 677, hole: { left: 0.142, top: 0.115, right: 0.149, bottom: 0.121 } },
} as const;
