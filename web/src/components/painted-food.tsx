import type { PlateShape } from "../lib/live-types";

// Paints validated food shapes in gouache and coloured pencil, after the team's style references
// (December 1): opaque colour with brush-tone variation inside each shape, edges in a darker shade
// of the food's own colour, and pencil texture lines. Used by every plate on the table, so the
// shared dish, the plates in each place setting and earlier pairs' dishes all look the same.
// Model output reaches the DOM only as validated path data and #rrggbb colours.

export function PaintFilters({ id }: { id: string }) {
  return <>
    <filter id={`${id}-paint`} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="3" seed="4" result="warp" />
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="5.5" xChannelSelector="R" yChannelSelector="G" result="wobble" />
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="9" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.6 1.42" result="dry" />
      <feComposite in="wobble" in2="dry" operator="in" />
    </filter>
    {/* Brush-tone patches: low-frequency noise thresholded into soft blotches inside the paint. */}
    <filter id={`${id}-tone-dark`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="3" seed="11" result="noise" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.4 0 0 0 -1.55" result="patches" />
      <feComposite in="SourceGraphic" in2="patches" operator="in" />
    </filter>
    <filter id={`${id}-tone-light`} x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="23" result="noise" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.6 0 0 0 -1.9" result="patches" />
      <feComposite in="SourceGraphic" in2="patches" operator="in" />
    </filter>
    {/* A soft shadow, so the food sits on the plate instead of floating on it. */}
    <filter id={`${id}-shadow`} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="3.2" />
    </filter>
    <filter id={`${id}-pencil`} x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="scratch" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.6" result="tooth" />
      <feComposite in="scratch" in2="tooth" operator="in" />
    </filter>
  </>;
}

export function PaintedFood({ shapes, selected, id, animate = false }: { shapes: PlateShape[]; selected?: string | null; id: string; animate?: boolean }) {
  const dim = (shape: PlateShape) => selected && shape.component_id !== selected ? shape.opacity * 0.3 : shape.opacity;
  const reveal = (index: number) => animate ? { className: "stitch", style: { "--i": Math.min(index, 40) } as React.CSSProperties } : {};
  const filled = shapes.map((shape, index) => ({ shape, index })).filter(({ shape }) => shape.fill !== "none");
  const lined = shapes.map((shape, index) => ({ shape, index })).filter(({ shape }) => shape.stroke !== "none" && shape.stroke_width > 0);
  // Paint first, then brush tone over the paint, then pencil on top.
  return <>
    <g filter={`url(#${id}-shadow)`} transform="translate(3 5)" aria-hidden="true">
      {filled.map(({ shape, index }) => <path key={index} d={shape.d} fill="#5b4a3a" opacity={dim(shape) * 0.22} />)}
    </g>
    {filled.map(({ shape, index }) => <g key={`f${index}`} {...reveal(index)} opacity={dim(shape)}>
      <path d={shape.d} fill={shape.fill} filter={`url(#${id}-paint)`} />
    </g>)}
    <g filter={`url(#${id}-tone-dark)`} aria-hidden="true">
      {filled.map(({ shape, index }) => <path key={index} d={shape.d} fill="#2b1d12" opacity={dim(shape) * 0.2} />)}
    </g>
    <g filter={`url(#${id}-tone-light)`} aria-hidden="true">
      {filled.map(({ shape, index }) => <path key={index} d={shape.d} fill="#fffaf0" opacity={dim(shape) * 0.28} />)}
    </g>
    {lined.map(({ shape, index }) => {
      const isFilled = shape.fill !== "none";
      return <g key={`l${index}`} {...reveal(index)} opacity={dim(shape)}>
        <path d={shape.d} fill="none" stroke={shape.stroke} strokeOpacity={isFilled ? 0.75 : 0.95}
          strokeWidth={isFilled ? Math.min(2, Math.max(1.1, shape.stroke_width)) : Math.min(3, Math.max(1.4, shape.stroke_width))}
          strokeLinejoin="round" strokeLinecap="round" filter={`url(#${id}-pencil)`} />
      </g>;
    })}
  </>;
}
