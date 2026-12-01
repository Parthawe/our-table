import { useId } from "react";
import type { MotifKey, PlateShape, Slot } from "../lib/live-types";
import { seatThread } from "./embroidery";
import { PaintFilters, PaintedFood } from "./painted-food";
import { stitchedMotifPaths } from "./motif-paths";

const ink = "#4b3f36";

// Renders validated path data as React elements, painted in gouache with a coloured-pencil line
// (Alfonssette's style references, December 1). No model output is injected as markup; colours come
// only from the validated #rrggbb fields, and the shapes themselves are not changed.
export function LivePlate({ shapes, selected, label, stitchIn = false }: { shapes: PlateShape[]; selected?: string | null; label: string; stitchIn?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <svg className={stitchIn ? "food-art live-plate stitch-in" : "food-art live-plate"} viewBox="0 0 400 400" role="img" aria-label={label}>
    <defs>
      <PaintFilters id={uid} />
    </defs>
    {/* The serving plate: cream ceramic with a soft shadow and a pencilled well */}
    <g filter={`url(#${uid}-paint)`}>
      <circle cx="205" cy="207" r="172" fill="#d9cdb6" opacity="0.6" />
      <circle cx="200" cy="200" r="172" fill="#fbf8f1" />
      <circle cx="200" cy="200" r="152" fill="#f7f2e8" />
    </g>
    <circle cx="200" cy="200" r="152" fill="none" stroke="#cfc3ab" strokeWidth="1.6" filter={`url(#${uid}-pencil)`} />
    <circle cx="200" cy="200" r="172" fill="none" stroke={ink} strokeOpacity="0.3" strokeWidth="1.4" filter={`url(#${uid}-pencil)`} />
    <PaintedFood shapes={shapes} selected={selected} id={uid} animate={stitchIn} />
  </svg>;
}

// The eight authored motifs, stitched. Claude may only choose among these keys.
export function Motif({ motif, slot }: { motif: MotifKey; slot?: Slot }) {
  return <svg className="motif" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke={slot ? seatThread[slot] : "currentColor"}
    strokeWidth="3.6" strokeDasharray="6 3.6" strokeLinecap="round" strokeLinejoin="round">
    {stitchedMotifPaths[motif].map((d, index) => <path key={index} d={d} />)}
  </svg>;
}
