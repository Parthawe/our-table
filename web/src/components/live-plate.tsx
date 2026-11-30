import type { MotifKey, PlateShape } from "../lib/live-types";

// Renders validated path data as React elements. No model output is injected as markup.
export function LivePlate({ shapes, selected, label }: { shapes: PlateShape[]; selected?: string | null; label: string }) {
  return <svg className="food-art live-plate" viewBox="0 0 400 400" role="img" aria-label={label}>
    <circle cx="200" cy="200" r="178" fill="#e9dfcc" />
    <circle cx="200" cy="200" r="170" fill="#fbf7ee" stroke="#b9ab92" strokeWidth="2" />
    <circle cx="200" cy="200" r="152" fill="none" stroke="#e2d8c4" strokeWidth="1.5" />
    {shapes.map((shape, index) => <path key={index} d={shape.d} fill={shape.fill} stroke={shape.stroke}
      strokeWidth={shape.stroke_width} strokeLinejoin="round" strokeLinecap="round"
      opacity={selected && shape.component_id !== selected ? shape.opacity * 0.3 : shape.opacity} />)}
  </svg>;
}

// Small authored line drawings. Claude may only choose among these keys.
const motifPaths: Record<MotifKey, string> = {
  pan: "M6 26a18 10 0 1 0 36 0a18 10 0 1 0-36 0M42 22l22-8M43 27l22-8",
  spoon: "M10 12c6-6 16-2 14 6s-12 8-14 2M22 20l26 26",
  pot: "M8 20h40v18c0 6-6 10-12 10H20c-6 0-12-4-12-10zM4 20h48M18 12c0-4 20-4 20 0",
  steam: "M16 44c-6-8 6-12 0-22s6-12 2-18M30 44c-6-8 6-12 0-22s6-12 2-18M44 44c-6-8 6-12 0-22",
  leaf: "M8 44C10 18 28 6 50 6c0 22-14 38-40 38M10 44L36 18",
  cup: "M10 16h30v18c0 8-6 12-15 12s-15-4-15-12zM40 20c8 0 8 12 0 12M14 8c2-3-2-5 0-7M24 8c2-3-2-5 0-7",
  flame: "M28 48c-12 0-18-8-16-18s10-12 8-24c10 6 18 16 18 26 0-6 4-8 6-10 2 14-4 26-16 26z",
  fork: "M18 6v16c0 4 4 6 6 6s6-2 6-6V6M24 6v14M24 28v22",
};

export function Motif({ motif }: { motif: MotifKey }) {
  return <svg className="motif" viewBox="0 0 66 52" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d={motifPaths[motif]} />
  </svg>;
}
