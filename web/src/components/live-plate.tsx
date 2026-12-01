import { useId } from "react";
import type { MotifKey, PlateShape, Slot } from "../lib/live-types";
import { seatThread } from "./embroidery";
import { stitchedMotifPaths } from "./motif-paths";

const ink = "#4b3f36";

// Renders validated path data as React elements, painted in gouache with a coloured-pencil line
// (Alfonssette's style references, December 1). No model output is injected as markup; colours come
// only from the validated #rrggbb fields, and the shapes themselves are not changed.
export function LivePlate({ shapes, selected, label, stitchIn = false }: { shapes: PlateShape[]; selected?: string | null; label: string; stitchIn?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return <svg className={stitchIn ? "food-art live-plate stitch-in" : "food-art live-plate"} viewBox="0 0 400 400" role="img" aria-label={label}>
    <defs>
      <filter id={`gouache-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="warp" />
        <feDisplacementMap in="SourceGraphic" in2="warp" scale="3" xChannelSelector="R" yChannelSelector="G" result="wobble" />
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="dry" />
        <feComposite in="wobble" in2="dry" operator="in" />
      </filter>
      <filter id={`pencil-${uid}`} x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="scratch" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.6" result="tooth" />
        <feComposite in="scratch" in2="tooth" operator="in" />
      </filter>
    </defs>
    {/* The serving plate: cream ceramic with a soft shadow and a pencilled well */}
    <g filter={`url(#gouache-${uid})`}>
      <circle cx="205" cy="207" r="172" fill="#d9cdb6" opacity="0.6" />
      <circle cx="200" cy="200" r="172" fill="#fbf8f1" />
      <circle cx="200" cy="200" r="152" fill="#f7f2e8" />
    </g>
    <circle cx="200" cy="200" r="152" fill="none" stroke="#cfc3ab" strokeWidth="1.6" filter={`url(#pencil-${uid})`} />
    <circle cx="200" cy="200" r="172" fill="none" stroke={ink} strokeOpacity="0.3" strokeWidth="1.4" filter={`url(#pencil-${uid})`} />
    {shapes.map((shape, index) => {
      const opacity = selected && shape.component_id !== selected ? shape.opacity * 0.3 : shape.opacity;
      const filled = shape.fill !== "none";
      return <g key={index} className="stitch" style={{ "--i": Math.min(index, 40) } as React.CSSProperties} opacity={opacity}>
        {filled && <path d={shape.d} fill={shape.fill} filter={`url(#gouache-${uid})`} />}
        {(shape.stroke !== "none" && shape.stroke_width > 0) && <path d={shape.d} fill="none" stroke={filled ? ink : shape.stroke}
          strokeOpacity={filled ? 0.7 : 1} strokeWidth={filled ? Math.min(2.2, Math.max(1.1, shape.stroke_width * 0.8)) : Math.min(2.8, Math.max(1.2, shape.stroke_width))}
          strokeLinejoin="round" strokeLinecap="round" filter={`url(#pencil-${uid})`} />}
      </g>;
    })}
  </svg>;
}

// The eight authored motifs, stitched. Claude may only choose among these keys.
export function Motif({ motif, slot }: { motif: MotifKey; slot?: Slot }) {
  return <svg className="motif" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke={slot ? seatThread[slot] : "currentColor"}
    strokeWidth="3.6" strokeDasharray="6 3.6" strokeLinecap="round" strokeLinejoin="round">
    {stitchedMotifPaths[motif].map((d, index) => <path key={index} d={d} />)}
  </svg>;
}
