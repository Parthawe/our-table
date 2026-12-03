import { NOTES, type NoteKey } from "../../lib/facing-flow";

// Every drawing the /about page shows, in the order the viewer steps through them. Sizes are the
// files' own pixels (web/public/table), so each piece keeps its shape before it loads.
// Captions say only what the table does with each drawing (see web/public/table/README.md).

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const withBase = (path: string) => (path.startsWith("/") ? `${base}${path}` : path);
export const art = (file: string) => withBase(`/table/${file}.webp`);

export type Slot = "A" | "B";
export type Piece = {
  id: string;
  file: string;
  w: number;
  h: number;
  title: string;
  line: string;
  // Post-its carry their question, written on the paper as on the table.
  note?: { text: string; light: boolean };
};

const seatName = (slot: Slot) => `Seat ${slot}`;
const palette = { A: "warm", B: "cool" } as const;

const seatPieces = (slot: Slot): Piece[] => {
  const s = slot.toLowerCase();
  const size = {
    A: { placemat: [1120, 742], glow: [821, 819], white: [938, 951], colour: [932, 973], fork: [234, 1428], knife: [169, 1428] },
    B: { placemat: [918, 564], glow: [960, 963], white: [955, 964], colour: [953, 948], fork: [275, 1426], knife: [151, 1428] },
  }[slot];
  const fork = slot === "A" ? "turquoise" : "yellow";
  const knife = slot === "A" ? "green" : "coral";
  return [
    { id: `placemat-${s}`, file: `ot_placemat_seat${slot}_${palette[slot]}`, w: size.placemat[0], h: size.placemat[1],
      title: `${seatName(slot)}'s placemat`, line: `The ${palette[slot]} placemat. Everything else on this seat sits on it.` },
    { id: `glow-${s}`, file: `ot_glow_seat${slot}_${palette[slot]}`, w: size.glow[0], h: size.glow[1],
      title: `${seatName(slot)}'s glow`, line: "It lights around the plate while that person is talking, so both know whose turn it is." },
    { id: `plate-${s}-white`, file: `ot_plate_seat${slot}_1-white`, w: size.white[0], h: size.white[1],
      title: `${seatName(slot)}'s plate, white`, line: "The plate as each person sits down." },
    { id: `plate-${s}-colour`, file: `ot_plate_seat${slot}_2-color`, w: size.colour[0], h: size.colour[1],
      title: `${seatName(slot)}'s plate, in colour`, line: "The same plate in colour. The white rim fades into this one when the listening question comes." },
    { id: `fork-${s}`, file: `ot_fork_seat${slot}_${fork}`, w: size.fork[0], h: size.fork[1],
      title: `${seatName(slot)}'s fork`, line: `The ${fork} fork.` },
    { id: `knife-${s}`, file: `ot_knife_seat${slot}_${knife}`, w: size.knife[0], h: size.knife[1],
      title: `${seatName(slot)}'s knife`, line: `The ${knife} knife.` },
    { id: `cup-${s}`, file: `ot_cup_seat${slot}`, w: 188, h: 185, title: `${seatName(slot)}'s cup`, line: "Each seat has its own cup." },
  ];
};

// The napkins are swapped on the table on purpose: the green one on A's warm mat, the yellow one on B's.
const napkins: Piece[] = [
  { id: "napkin-green", file: "ot_napkin_seatB_green", w: 492, h: 1105, title: "The green napkin", line: "It lies on Seat A's warm mat. The napkins are swapped on purpose." },
  { id: "napkin-yellow", file: "ot_napkin_seatA_yellow", w: 562, h: 1105, title: "The yellow napkin", line: "It lies on Seat B's cool mat. The napkins are swapped on purpose." },
];

const noteFile: Record<NoteKey, string> = { intro: "0-instruction", q1: "1-q1", q2: "2-q2", q3: "3-q3", q4: "4-q4", keep: "5-q5" };
const noteSize: Record<Slot, Record<NoteKey, [number, number]>> = {
  A: { intro: [277, 247], q1: [267, 223], q2: [266, 216], q3: [294, 255], q4: [284, 257], keep: [269, 280] },
  B: { intro: [229, 221], q1: [257, 247], q2: [224, 223], q3: [252, 247], q4: [241, 225], keep: [228, 223] },
};
// The darkest papers take light writing, as on the table.
const lightInk = new Set(["B:q1", "B:q3"]);
const noteKeys = ["intro", "q1", "q2", "q3", "q4", "keep"] as const;
const noteTitle = (key: NoteKey) => (key === "intro" ? "first note" : key === "keep" ? "keep note" : `note ${key.slice(1)}`);

const notePieces = (slot: Slot): Piece[] => noteKeys.map((key) => {
  const [w, h] = noteSize[slot][key];
  const text = NOTES.find((note) => note.key === key)?.text ?? "";
  return {
    id: `note-${slot.toLowerCase()}-${key}`, file: `ot_note_seat${slot}_${noteFile[key]}`, w, h,
    title: `${seatName(slot)}'s ${noteTitle(key)}`, line: key === "keep" ? "The last note: both slide it away to keep the plate." : "Each question is its own post-it, in its own shape.",
    note: { text, light: lightInk.has(`${slot}:${key}`) },
  };
});

const arrows: Piece[] = [
  { id: "arrow-a", file: "ot_note_arrow_seatA", w: 443, h: 118, title: "Seat A's arrow", line: "It points right, the way a finished note slides off the plate." },
  { id: "arrow-b", file: "ot_note_arrow_seatB", w: 417, h: 121, title: "Seat B's arrow", line: "It points right, the way a finished note slides off the plate." },
];

const shared: Piece[] = [
  { id: "shared-plate", file: "ot_shared_plate", w: 953, h: 946, title: "The shared plate",
    line: "The rim carries both seats' flowers. Claude paints the pair's dish in its white centre." },
  { id: "shared-dish", file: "ot_shared_dish-on-plate", w: 953, h: 946, title: "The painted dish",
    line: "Alfonssette's own painted dish on the shared plate, from the storyboard. The sample replay shows it." },
  { id: "name-line", file: "ot_shared_name-line", w: 1538, h: 39, title: "The name line", line: "The line the dish's name sits on, under the shared plate." },
];

const frameLine = "A frame for the MoMA work matched to the plate. The table uses the brown frames; the bronze ones are spares.";
const frames: Piece[] = [
  { id: "frame-h-brown", file: "ot_shared_frame-horizontal_brown", w: 652, h: 603, title: "Brown frame, landscape", line: frameLine },
  { id: "frame-v-brown", file: "ot_shared_frame-vertical_brown", w: 557, h: 677, title: "Brown frame, portrait", line: frameLine },
  { id: "frame-h-bronze", file: "ot_shared_frame-horizontal_bronze", w: 670, h: 596, title: "Bronze frame, landscape", line: frameLine },
  { id: "frame-v-bronze", file: "ot_shared_frame-vertical_bronze", w: 529, h: 666, title: "Bronze frame, portrait", line: frameLine },
];

export const PIECES: readonly Piece[] = [
  ...seatPieces("A"), napkins[0]!, ...seatPieces("B"), napkins[1]!,
  ...notePieces("A"), arrows[0]!, ...notePieces("B"), arrows[1]!,
  ...shared, ...frames,
];

export const pieceIndex = (id: string) => PIECES.findIndex((piece) => piece.id === id);
export const pieceById = (id: string) => {
  const piece = PIECES.find((item) => item.id === id);
  if (!piece) throw new Error(`No drawing called ${id}`);
  return piece;
};
