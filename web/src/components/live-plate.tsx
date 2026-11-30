import { useId } from "react";
import type { MotifKey, PlateShape, Slot } from "../lib/live-types";
import { nearestThread, quietThread, seatThread, type Thread } from "./embroidery";
import { stitchedMotifPaths } from "./motif-paths";

// Running stitch for outlines, a shorter back stitch for texture lines.
const outlineStitch = "7 3.2";
const detailStitch = "4 2.6";
const brown = nearestThread("#6b4a33") as Thread;

function stitchShape(shape: PlateShape) {
  const fill = shape.fill === "none" ? null : nearestThread(shape.fill);
  const stroke = shape.stroke === "none" ? null : nearestThread(shape.stroke);
  // A filled food is outlined in its own thread; pale foods borrow their ink line so they stay visible on linen.
  const outline = fill && fill.name !== "cream" ? fill : stroke ?? fill ?? brown;
  return {
    fill,
    outline: outline.hex,
    width: fill ? Math.min(3.2, Math.max(2, shape.stroke_width * 1.15)) : Math.min(2.8, Math.max(1.4, shape.stroke_width)),
    dash: fill ? outlineStitch : detailStitch,
  };
}

// Renders validated path data as React elements, stitched in a fixed thread palette.
// No model output is injected as markup, and the shapes themselves are not changed.
export function LivePlate({ shapes, selected, label, stitchIn = false }: { shapes: PlateShape[]; selected?: string | null; label: string; stitchIn?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const stitched = shapes.map(stitchShape);
  const fills = [...new Map(stitched.filter((item) => item.fill).map((item) => [item.fill!.name, item.fill!])).values()];
  return <svg className={stitchIn ? "food-art live-plate stitch-in" : "food-art live-plate"} viewBox="0 0 400 400" role="img" aria-label={label}>
    <defs>
      {fills.map((thread) => <pattern key={thread.name} id={`fill-${thread.name}-${uid}`} patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(38)">
        <rect width="6" height="6" fill={thread.hex} opacity="0.28" />
        <line x1="0" y1="3" x2="6" y2="3" stroke={thread.hex} strokeWidth="1.5" strokeDasharray="3.2 2.8" strokeLinecap="round" />
      </pattern>)}
      <filter id={`raised-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
        <feDropShadow dx="0.4" dy="0.7" stdDeviation="0.35" floodColor="#3a2a1c" floodOpacity="0.35" />
      </filter>
    </defs>
    <circle cx="200" cy="200" r="170" fill="#fbf6ea" fillOpacity="0.28" stroke={brown.hex} strokeWidth="2.6" strokeDasharray="8 4" strokeLinecap="round" />
    <circle cx="200" cy="200" r="152" fill="none" stroke={quietThread} strokeWidth="2" strokeDasharray="0.1 6.5" strokeLinecap="round" />
    <g filter={`url(#raised-${uid})`}>
      {shapes.map((shape, index) => {
        const stitch = stitched[index];
        return <g key={index} className="stitch" style={{ "--i": Math.min(index, 40) } as React.CSSProperties}>
          <path d={shape.d} fill={stitch.fill ? `url(#fill-${stitch.fill.name}-${uid})` : "none"} stroke={stitch.outline}
            strokeWidth={stitch.width} strokeDasharray={stitch.dash} strokeLinejoin="round" strokeLinecap="round"
            opacity={selected && shape.component_id !== selected ? shape.opacity * 0.3 : shape.opacity} />
        </g>;
      })}
    </g>
  </svg>;
}

// The eight authored motifs, stitched. Claude may only choose among these keys.
export function Motif({ motif, slot }: { motif: MotifKey; slot?: Slot }) {
  return <svg className="motif" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke={slot ? seatThread[slot] : "currentColor"}
    strokeWidth="3.6" strokeDasharray="6 3.6" strokeLinecap="round" strokeLinejoin="round">
    {stitchedMotifPaths[motif].map((d, index) => <path key={index} d={d} />)}
  </svg>;
}
