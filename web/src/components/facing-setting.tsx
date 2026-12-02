import { useId } from "react";
import type { PlateShape, Slot } from "../lib/live-types";
import { PaintFilters, PaintedFood } from "./painted-food";

// The face-to-face place setting (storyboard V2), painted in gouache with pencil edges: a folded
// triangle napkin and the fork on the left, the knife and a glass on the right, and a plate in the
// seat's colour (A orange, B blue). Each piece is its own small SVG so the page can lay them out,
// clear the cutlery for the naming and slide the plates together.

export const seatColour: Record<Slot, { main: string; light: string; dark: string }> = {
  A: { main: "#d9803f", light: "#f0b382", dark: "#9c5121" },
  B: { main: "#4c74ad", light: "#9bb6dd", dark: "#2c4c7c" },
};
const silver = "#a9a9a6";

function Gouache({ id }: { id: string }) {
  return <defs>
    <filter id={`${id}-g`} x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="7" result="warp" />
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="wobble" />
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="grain" />
      <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.8 1.2" result="dry" />
      <feComposite in="wobble" in2="dry" operator="in" />
    </filter>
    <filter id={`${id}-p`} x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>;
}
const useSvgId = () => useId().replace(/:/g, "");

export function Napkin() {
  const id = useSvgId();
  return <svg className="piece piece-napkin" viewBox="0 0 100 170" aria-hidden="true">
    <Gouache id={id} />
    <g filter={`url(#${id}-g)`}>
      <path d="M50 6 L94 162 L6 162 Z" fill="#f4eddf" />
      <path d="M50 6 L58 162 L6 162 Z" fill="#e8dcc6" />
    </g>
    <path d="M50 6 L94 162 L6 162 Z M50 6 L58 162" fill="none" stroke="#b9ab90" strokeWidth="1.4" strokeLinejoin="round" filter={`url(#${id}-p)`} />
  </svg>;
}

export function Fork() {
  const id = useSvgId();
  return <svg className="piece piece-fork" viewBox="0 0 40 220" aria-hidden="true">
    <Gouache id={id} />
    <path filter={`url(#${id}-g)`} fill={silver} d="M8 6v40q0 14 9 17v145q0 6 3 6t3-6V63q9-3 9-17V6h-3v38h-3V6h-3v38h-3V6h-3v38h-3V6z" />
    <path d="M20 70v130" stroke="#f2f2ef" strokeWidth="1.6" filter={`url(#${id}-p)`} />
  </svg>;
}

export function Knife() {
  const id = useSvgId();
  return <svg className="piece piece-knife" viewBox="0 0 40 220" aria-hidden="true">
    <Gouache id={id} />
    <g filter={`url(#${id}-g)`} fill={silver}>
      <path d="M15 6q14 10 14 50v34H15z" />
      <rect x="14" y="92" width="11" height="122" rx="5.5" />
    </g>
    <path d="M19 16q6 10 6 40M19 100v104" stroke="#f2f2ef" strokeWidth="1.6" fill="none" filter={`url(#${id}-p)`} />
  </svg>;
}

export function Glass() {
  const id = useSvgId();
  return <svg className="piece piece-glass" viewBox="0 0 100 100" aria-hidden="true">
    <Gouache id={id} />
    <g filter={`url(#${id}-g)`}>
      <circle cx="50" cy="50" r="44" fill="#e9eef1" />
      <circle cx="50" cy="50" r="34" fill="#f8fafb" />
    </g>
    <circle cx="50" cy="50" r="44" fill="none" stroke="#a9b8c2" strokeWidth="2" filter={`url(#${id}-p)`} />
    <path d="M30 34q8-10 20-12" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" />
  </svg>;
}

// A seat's plate, painted in its colour.
export function SeatPlateArt({ slot }: { slot: Slot }) {
  const id = useSvgId(), colour = seatColour[slot];
  return <svg className="piece piece-plate" viewBox="0 0 400 400" aria-hidden="true">
    <Gouache id={id} />
    <g filter={`url(#${id}-g)`}>
      <circle cx="204" cy="208" r="190" fill="#00000014" />
      <circle cx="200" cy="200" r="190" fill={colour.main} />
      <circle cx="200" cy="200" r="150" fill={colour.light} opacity="0.35" />
    </g>
    <circle cx="200" cy="200" r="150" fill="none" stroke={colour.dark} strokeOpacity="0.35" strokeWidth="2" filter={`url(#${id}-p)`} />
    <circle cx="200" cy="200" r="189" fill="none" stroke={colour.dark} strokeOpacity="0.45" strokeWidth="2" filter={`url(#${id}-p)`} />
  </svg>;
}

// The shared plate after the merge: white, with the two colours bled in as gouache until the dish is
// drawn on top. `food` paints the dish; `finished` turns the plate white with its painted rim (the rim
// itself is CSS round this SVG, so its colours can blend).
export function SharedPlateArt({ food, bleed, label }: { food?: PlateShape[]; bleed: boolean; label?: string }) {
  const id = useSvgId();
  return <svg className="piece piece-shared" viewBox="0 0 400 400" {...(food && label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
    <Gouache id={id} />
    <PaintFilters id={`${id}-food`} />
    <g filter={`url(#${id}-g)`}>
      <circle cx="200" cy="200" r="190" fill="#fffdf8" />
    </g>
    <g className={`shared-bleed${bleed ? " on" : ""}`} filter={`url(#${id}-g)`}>
      <circle cx="160" cy="180" r="92" fill={seatColour.A.main} opacity="0.85" />
      <circle cx="245" cy="225" r="92" fill={seatColour.B.main} opacity="0.85" />
    </g>
    <circle cx="200" cy="200" r="152" fill="none" stroke="#d8d2c2" strokeWidth="1.6" filter={`url(#${id}-p)`} />
    {food && <g className="shared-food"><PaintedFood shapes={food} id={`${id}-food`} /></g>}
  </svg>;
}
