import type { CSSProperties } from "react";

// A symbol in Alfonssette's coloured-pencil hand, like the arrows on the notes in public/table: a
// wide, grainy stroke in the seat's colour with a thinner, darker line pressed along it. The rough
// edge and the paper's tooth come from one pair of filters, drawn once on the table (SymbolPencil).

export function SymbolPencil() {
  // userSpaceOnUse: a flat drawing (waves) would otherwise get a filter box too thin to show it.
  const box = { filterUnits: "userSpaceOnUse", x: -12, y: -12, width: 124, height: 124 } as const;
  return <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
    <defs>
      <filter id="symbol-pencil" {...box}>
        <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="rough" />
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.5" result="tooth" />
        <feComposite in="rough" in2="tooth" operator="in" />
      </filter>
      <filter id="symbol-pencil-line" {...box}>
        <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="11" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  </svg>;
}

export function SymbolDoodle({ d, seat, label, className = "", style }: { d: string; seat: "A" | "B"; label: string; className?: string; style?: CSSProperties }) {
  return <svg className={`symbol-art from-${seat.toLowerCase()} ${className}`.trim()} viewBox="0 0 100 100" role="img" aria-label={label} style={style}>
    <path className="symbol-crayon" d={d} pathLength={1} filter="url(#symbol-pencil)" />
    <path className="symbol-line" d={d} pathLength={1} filter="url(#symbol-pencil-line)" transform="translate(0.5 -0.4)" />
  </svg>;
}
