import type { PlateShape } from "../lib/live-types";

// Paints validated food shapes like Alfonssette's coloured-pencil dish (public/table/
// ot_shared_dish-on-plate.webp): every shape in drawing order, so a sauce stays under the noodles
// and the garnish lands on top; crisp edges with only a slight hand waver; soft tone variation
// inside the colour; and the paper's tooth showing through in fine pencil grain. Used by every
// plate on the table, so the shared dish, the place settings and earlier pairs' dishes all match.
// Model output reaches the DOM only as validated path data and #rrggbb colours.

export function PaintFilters({ id }: { id: string }) {
  return <>
    <filter id={`${id}-pencil`} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
      {/* A slight hand waver, small enough that edges stay crisp at full size. */}
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="warp" />
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="hand" />
      {/* Tone: broad, gentle light and dark patches, as layered pencil leaves them. */}
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="11" result="toneNoise" />
      <feColorMatrix in="toneNoise" type="matrix" values="0.2 0 0 0 0.9  0.2 0 0 0 0.9  0.2 0 0 0 0.9  0 0 0 0 1" result="tone" />
      <feBlend in="hand" in2="tone" mode="multiply" result="toned" />
      <feComposite in="toned" in2="hand" operator="in" result="painted" />
      {/* Tooth: fine, slightly streaky grain where the paper shows through the pencil. */}
      <feTurbulence type="fractalNoise" baseFrequency="0.85 0.32" numOctaves="2" seed="7" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.8 1.95" result="tooth" />
      <feComposite in="painted" in2="tooth" operator="in" />
    </filter>
    {/* A soft shadow, so the food sits on the plate instead of floating on it. */}
    <filter id={`${id}-shadow`} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="2.6" />
    </filter>
  </>;
}

export function PaintedFood({ shapes, selected, id, animate = false }: { shapes: PlateShape[]; selected?: string | null; id: string; animate?: boolean }) {
  const dim = (shape: PlateShape) => selected && shape.component_id !== selected ? shape.opacity * 0.3 : shape.opacity;
  const reveal = (index: number) => animate ? { className: "stitch", style: { "--i": Math.min(index, 40) } as React.CSSProperties } : {};
  const filled = shapes.map((shape, index) => ({ shape, index })).filter(({ shape }) => shape.fill !== "none");
  return <>
    <g filter={`url(#${id}-shadow)`} transform="translate(2 3)" aria-hidden="true">
      {filled.map(({ shape, index }) => <path key={index} d={shape.d} fill="#5b4a3a" opacity={dim(shape) * 0.16} />)}
    </g>
    <g filter={`url(#${id}-pencil)`}>
      {shapes.map((shape, index) => {
        const lined = shape.stroke !== "none" && shape.stroke_width > 0;
        return <g key={index} {...reveal(index)} opacity={dim(shape)}>
          <path d={shape.d} fill={shape.fill} stroke={lined ? shape.stroke : "none"} strokeWidth={lined ? shape.stroke_width : undefined}
            strokeLinejoin="round" strokeLinecap="round" />
        </g>;
      })}
    </g>
  </>;
}
