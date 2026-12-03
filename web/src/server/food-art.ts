import type { PlateShape } from "../lib/live-types.ts";

// Authored food drawings for the shared plate, after the table's painted dish
// (public/table/ot_shared_dish-on-plate.webp): flat coloured-pencil fills, a crisp outline in a darker
// shade of the food's own colour, and the details a person recognises at a glance (noodle strands,
// scored fish skin, lime segments, a pea's highlight). Claude chooses forms, colours and placement;
// this file draws them. The output is ordinary PlateShape path data, so validation, the renderer and
// saved plates are unchanged. Small repeated marks (strands, grains, peas) share one compound path
// per colour, which keeps a whole plate well under the shape limit.

export const foodForms = {
  // Bases: one food that holds the others, usually drawn first, large and near the centre.
  noodles: "base: a swirled nest of noodles, Maggi, ramen or spaghetti",
  rice: "base: a mound of rice, biryani, couscous or other grains",
  curry: "base: a pool of sauce, curry, stew, dal, gravy or soup poured on the plate",
  soup: "a bowl of soup or broth",
  flatbread: "base: a round flatbread with char spots: roti, chapati, naan, tortilla, dosa, crepe, pancake, pizza base",
  greens: "base: a heap of broad leaves: salad, lettuce, spinach, cabbage, saag, colocasia or patra leaves",
  mound: "base: a soft heap with a spoon swirl: mashed potato, porridge, polenta, halwa, hummus, a sweet",
  // Mains: the food that sits on the base.
  pieces: "main: three pieces of fried fish, chicken, paneer, tofu or meat, fanned like a served portion",
  fillet: "main: one large piece of fish, chicken or meat, such as a steak or a whole breast, in its pan juices",
  fish: "main: a whole fried or grilled fish with head, fins and tail",
  egg: "main: a fried egg, sunny side up",
  bread: "main: a slice of bread or toast",
  dumplings: "main: three or four dumplings, momos or buns with pleated tops",
  sticks: "main: a pile of fries, chips, carrot sticks or spring rolls",
  cake: "main: a slice of cake, pie or tart",
  fruit: "main: a whole round fruit, potato or onion",
  slices: "main or garnish: three overlapping round slices: tomato, cucumber, banana, potato, eggplant",
  // Garnish: small things scattered last, on top. For these, size is how widely they are scattered.
  wheel: "garnish: one citrus wheel with segments: lime, lemon, orange",
  peas: "garnish: scattered peas, chickpeas, beans, berries or other small round things",
  diced: "garnish: scattered small cubes: diced carrot, potato, corn, chopped vegetables, paneer cubes",
  herbs: "garnish: scattered herb leaves: coriander, cilantro, mint, basil, parsley, curry leaves",
  slivers: "garnish: scattered thin crescents: sliced onion, spring onion, chilli, almond flakes, coconut shavings",
} as const;
export type FoodForm = keyof typeof foodForms;
export const foodFormKeys = Object.keys(foodForms) as FoodForm[];

// Named colours keep every plate in the reference painting's warm palette and spare the model from inventing hex codes.
export const foodColours = {
  noodle_yellow: "#f2cf7c", masala_orange: "#ee8f4c", wheat: "#e6c18a", golden_fried: "#ec9a4e", toast_brown: "#bb7639",
  dark_crust: "#6a3434", rice_white: "#faf6ec", cream: "#f1e4c6", curry_orange: "#e57c36", turmeric: "#eaae2e",
  tomato_red: "#e2533b", chili_red: "#c5372b", carrot_orange: "#ee7f3a", leaf_green: "#5c9b4b", pea_green: "#8dc153",
  herb_dark_green: "#2f6e45", aubergine: "#6b3f5e", onion_purple: "#b48ccd", salmon_pink: "#eb9c80", chocolate: "#5b3a29",
  berry: "#a52d52", lime: "#b3d36a", lemon_yellow: "#f3d553", coconut: "#fcf5e6", egg_yolk: "#f5b42c", soy_brown: "#6b4226",
  broth_gold: "#ebc47a",
} as const;
export type FoodColour = keyof typeof foodColours;
export const foodColourKeys = Object.keys(foodColours) as FoodColour[];

export type FoodElement = {
  component_id: string;
  form: FoodForm;
  x: number; // centre on the 400 × 400 plate
  y: number;
  size: number; // 0.4 to 2.4; 1 is about a quarter of the plate across
  rotation: number; // degrees
  main: FoodColour;
  accent: FoodColour;
};

const CENTRE = 200;
const FOOD_RADIUS = 150;
const BASE = 52; // radius of a size-1 form, in plate units
const MIN_SIZE = 0.4;
const MAX_SIZE = 2.4;
const PAPER = "#fdf8ee";

type Pt = [number, number];
// A drawing frame: centre on the plate, plate units per local unit, and turn in degrees. Forms draw
// in local units where 1 is the form's radius.
type Frame = { cx: number; cy: number; s: number; rot: number };
type Paint = { main: string; accent: string; id: string; rand: () => number; k: number };

// Deterministic jitter so a plate draws the same way every time it is shown.
function rng(seed: number) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const n = (value: number) => Number(value.toFixed(1));
const TAU = Math.PI * 2;

function exact(f: Frame, [x, y]: Pt): Pt {
  const a = (f.rot * Math.PI) / 180;
  return [f.cx + (x * Math.cos(a) - y * Math.sin(a)) * f.s, f.cy + (x * Math.sin(a) + y * Math.cos(a)) * f.s];
}
const at = (f: Frame, pt: Pt): Pt => { const [x, y] = exact(f, pt); return [n(x), n(y)]; };
const xy = (pt: Pt) => `${pt[0]} ${pt[1]}`;
// A frame inside another, for a piece of a form (one fish piece, one leaf).
const inner = (f: Frame, pt: Pt, scale: number, turn: number): Frame => {
  const [cx, cy] = exact(f, pt);
  return { cx, cy, s: f.s * scale, rot: f.rot + turn };
};
// Local units for a length given in plate units, so garnish keeps a real size at any spread.
const units = (f: Frame, plate: number) => plate / f.s;

// ---------- Path builders (local points in, plate path data out) ----------

// A smooth closed outline through the points (Catmull-Rom as cubic Béziers).
function closed(f: Frame, local: Pt[]) {
  const pts = local.map((pt) => at(f, pt));
  const len = pts.length;
  let d = `M${xy(pts[0])}`;
  for (let i = 0; i < len; i += 1) {
    const p0 = pts[(i - 1 + len) % len], p1 = pts[i], p2 = pts[(i + 1) % len], p3 = pts[(i + 2) % len];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${xy(p2)}`;
  }
  return `${d}Z`;
}
// A smooth open line through the points (quadratic curves between midpoints).
function open(f: Frame, local: Pt[]) {
  const pts = local.map((pt) => at(f, pt));
  if (pts.length < 3) return `M${xy(pts[0])}L${xy(pts[pts.length - 1])}`;
  let d = `M${xy(pts[0])}`;
  for (let i = 1; i < pts.length - 1; i += 1) d += `Q${xy(pts[i])} ${n((pts[i][0] + pts[i + 1][0]) / 2)} ${n((pts[i][1] + pts[i + 1][1]) / 2)}`;
  return `${d}L${xy(pts[pts.length - 1])}`;
}
// An exact ellipse from four cubic arcs; `turn` in radians.
function ellipse(f: Frame, cx: number, cy: number, rx: number, ry: number, turn = 0) {
  const k = 0.5523;
  const u: Pt = [Math.cos(turn) * rx, Math.sin(turn) * rx], v: Pt = [-Math.sin(turn) * ry, Math.cos(turn) * ry];
  const p = (a: number, b: number) => xy(at(f, [cx + u[0] * a + v[0] * b, cy + u[1] * a + v[1] * b]));
  return `M${p(1, 0)}C${p(1, k)} ${p(k, 1)} ${p(0, 1)}C${p(-k, 1)} ${p(-1, k)} ${p(-1, 0)}C${p(-1, -k)} ${p(-k, -1)} ${p(0, -1)}C${p(k, -1)} ${p(1, -k)} ${p(1, 0)}Z`;
}
// A pointed oval: a rice grain, a seed, a highlight.
function lens(f: Frame, cx: number, cy: number, length: number, width: number, turn: number) {
  const dx = Math.cos(turn) * length / 2, dy = Math.sin(turn) * length / 2, nx = -Math.sin(turn) * width, ny = Math.cos(turn) * width;
  return `M${xy(at(f, [cx - dx, cy - dy]))}Q${xy(at(f, [cx + nx, cy + ny]))} ${xy(at(f, [cx + dx, cy + dy]))}Q${xy(at(f, [cx - nx, cy - ny]))} ${xy(at(f, [cx - dx, cy - dy]))}Z`;
}
// A closed, gently irregular outline around an ellipse.
function blob(f: Frame, ox: number, oy: number, rx: number, ry: number, wobble: number, rand: () => number, count = 12, tilt = 0) {
  const pts: Pt[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU + tilt, k = 1 + (rand() - 0.5) * wobble;
    pts.push([ox + Math.cos(a) * rx * k, oy + Math.sin(a) * ry * k]);
  }
  return closed(f, pts);
}
// A rectangle with rounded corners, centred on the frame: a fry, a cube.
function roundedRect(f: Frame, halfW: number, halfH: number, radius: number) {
  const r = Math.min(radius, halfW, halfH);
  const p = (x: number, y: number) => xy(at(f, [x, y]));
  return `M${p(-halfW + r, -halfH)}L${p(halfW - r, -halfH)}Q${p(halfW, -halfH)} ${p(halfW, -halfH + r)}L${p(halfW, halfH - r)}Q${p(halfW, halfH)} ${p(halfW - r, halfH)}` +
    `L${p(-halfW + r, halfH)}Q${p(-halfW, halfH)} ${p(-halfW, halfH - r)}L${p(-halfW, -halfH + r)}Q${p(-halfW, -halfH)} ${p(-halfW + r, -halfH)}Z`;
}
// A loose, lobed outline (a pool of sauce, a heap of noodles): the radius swells and dips in a few
// broad waves rather than at every point, so the edge looks poured or piled, not wobbly.
function lobes(amount: number, rand: () => number) {
  const phase = [rand() * TAU, rand() * TAU, rand() * TAU];
  return (a: number) => 1 + amount * (0.5 * Math.sin(2 * a + phase[0]) + 0.32 * Math.sin(3 * a + phase[1]) + 0.18 * Math.sin(5 * a + phase[2]));
}
function organic(f: Frame, ox: number, oy: number, rx: number, ry: number, amount: number | ((a: number) => number), rand: () => number, count = 22) {
  const k = typeof amount === "number" ? lobes(amount, rand) : amount;
  const pts: Pt[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * TAU;
    pts.push([ox + Math.cos(a) * rx * k(a), oy + Math.sin(a) * ry * k(a)]);
  }
  return closed(f, pts);
}
const arcPts = (cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 12): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt; });
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// Points spread over a disc without crowding, for scattered garnish.
function scatter(rand: () => number, count: number, radius: number, gap: number): Pt[] {
  const pts: Pt[] = [];
  for (let tries = 0; pts.length < count && tries < count * 30; tries += 1) {
    const a = rand() * TAU, r = Math.sqrt(rand()) * radius;
    const pt: Pt = [Math.cos(a) * r, Math.sin(a) * r];
    if (pts.every((other) => Math.hypot(other[0] - pt[0], other[1] - pt[1]) >= gap)) pts.push(pt);
  }
  return pts;
}

// ---------- Colour and shape helpers ----------

// A darker (amount < 0) or lighter (amount > 0) version of a #rrggbb colour.
export function shade(hex: string, amount: number) {
  const value = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount);
  return `#${[value >> 16, (value >> 8) & 255, value & 255].map((c) => mix(c).toString(16).padStart(2, "0")).join("")}`;
}
// A blend of two #rrggbb colours.
function blend(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  return `#${[16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t).toString(16).padStart(2, "0")).join("")}`;
}
// The reference painting's outlines are a darker, warmer pencil of the food's own colour, never black.
const outlineOf = (fill: string) => blend(shade(fill, -0.34), "#7a2e1e", 0.25);
// A filled shape with a crisp outline in a darker shade of its own colour.
const paint = (p: Paint, d: string, fill: string, width = 1.3, outline = outlineOf(fill), opacity = 1): PlateShape =>
  ({ component_id: p.id, d, fill, stroke: outline, stroke_width: n(width * p.k), opacity });
const flat = (p: Paint, d: string, fill: string, opacity = 1): PlateShape =>
  ({ component_id: p.id, d, fill, stroke: "none", stroke_width: 0, opacity });
const line = (p: Paint, d: string, colour: string, width = 1.2, opacity = 0.95): PlateShape =>
  ({ component_id: p.id, d, fill: "none", stroke: colour, stroke_width: n(width * p.k), opacity });
// Many small marks of one colour in as few paths as the 3000-character limit allows.
function group(parts: string[], make: (d: string) => PlateShape): PlateShape[] {
  const shapes: PlateShape[] = [];
  let d = "";
  for (const part of parts) {
    if (d && d.length + part.length > 2900) { shapes.push(make(d)); d = ""; }
    d += part;
  }
  if (d) shapes.push(make(d));
  return shapes;
}
const keepInside = ([x, y]: Pt, radius: number): Pt => { const r = Math.hypot(x, y); return r > radius ? [(x / r) * radius, (y / r) * radius] : [x, y]; };

// ---------- The forms ----------

// One piece of fish, chicken or paneer, as in the reference painting: an uneven, slightly curved piece in rich
// orange with redder and lighter patches, a dark charred skin along one edge, and red cross-hatching
// that runs with the piece.
// taper narrows the right-hand end, for a single fillet that thins towards its tail.
function slab(f: Frame, p: Paint, taper = 0): PlateShape[] {
  const j = () => (p.rand() - 0.5) * 0.16;
  const corners: Pt[] = [[-0.95 + j(), -0.5 + j()], [0.92 + j(), (-0.62 + j()) * (1 - taper)], [1 + j(), (0.48 + j()) * (1 - taper)], [-0.9 + j(), 0.6 + j()]];
  // Each side bows outward a little, the top (skin) side most, so the piece looks curved.
  const bow = [0.1, 0.05, 0.08, 0.05].map((value) => value + p.rand() * 0.05);
  const side = (i: number, t: number, inset = 0): Pt => {
    const from = corners[i], to = corners[(i + 1) % 4];
    const [x, y] = lerp(from, to, t), dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy);
    const out = bow[i] * Math.sin(Math.PI * t) - inset;
    return [x + (dy / len) * out, y - (dx / len) * out];
  };
  const outline: Pt[] = [];
  for (let i = 0; i < 4; i += 1) for (const t of [0.1, 0.5, 0.9]) outline.push(side(i, t));
  const body = blend(p.main, "#f07c48", 0.3);
  // The crisp skin: a dark, ragged band just inside the top side, with a lighter crackle in it.
  const band: Pt[] = [];
  for (let i = 0; i <= 12; i += 1) band.push(side(0, 0.06 + (i / 12) * 0.88, 0.04));
  for (let i = 12; i >= 0; i -= 1) band.push(side(0, 0.06 + (i / 12) * 0.88, 0.17 + (i % 2 ? 0.05 : -0.02) + (p.rand() - 0.5) * 0.05));
  const crackle = Array.from({ length: 17 }, (_, i) => side(0, 0.1 + (i / 16) * 0.8, 0.1 + (i % 2 ? 0.03 : -0.03)));
  // Hatching in short '#' clusters, laid along the piece.
  const hatchColour = blend(p.main, "#b83226", 0.6);
  const hatches: string[] = [];
  for (let row = 0; row < 2; row += 1) for (let col = 0; col < 3; col += 1) {
    if (p.rand() < 0.2) continue;
    const cx = -0.55 + col * 0.55 + (p.rand() - 0.5) * 0.2, cy = (0.02 + row * 0.3 + (p.rand() - 0.5) * 0.1) * (1 - taper * (cx + 1) / 2), tilt = (p.rand() - 0.5) * 0.3;
    for (const o of [-0.055, 0.055]) {
      hatches.push(open(f, [[cx - 0.15, cy + o - 0.15 * tilt], [cx + 0.15, cy + o + 0.15 * tilt]]));
      hatches.push(open(f, [[cx + o - 0.05, cy - 0.13], [cx + o + 0.05, cy + 0.13]]));
    }
  }
  return [
    paint(p, closed(f, outline), body, 1.4),
    // Coloured-pencil build-up: a redder patch toward the skin and a lighter one toward the cut side.
    flat(p, organic(f, 0.1, -0.12, 0.62, 0.3, 0.3, p.rand, 14), blend(body, "#d4462f", 0.35), 0.35),
    flat(p, organic(f, -0.2, 0.3, 0.5, 0.2, 0.3, p.rand, 14), shade(body, 0.3), 0.5),
    ...group(hatches, (d) => line(p, d, hatchColour, 1.2, 0.8)),
    paint(p, closed(f, band), p.accent, 0.8),
    line(p, open(f, crackle), shade(p.accent, 0.35), 1, 0.75),
    line(p, open(f, [side(2, 0.2, 0.08), side(2, 0.5, 0.09), side(2, 0.8, 0.08)]), shade(body, 0.45), 1.3, 0.6),
  ];
}

// One broad leaf lying on the plate, from its stalk end (-1) to a rounded tip (+1): a soft, uneven
// edge, a slight bend, a stalk stub, a midrib and curved side veins, and one half catching the light,
// like a coloured-pencil leaf. Returns local outlines; the caller paints them.
function broadLeaf(width: number, bend: number, rand: () => number) {
  const bent = ([x, y]: Pt): Pt => [x, y + bend * (x * x - 0.4)];
  // Half-width along the leaf (t from stalk to tip): widest a little below the middle, rounded at both ends.
  const half = (t: number) => width * Math.sin(Math.PI * (0.06 + 0.9 * t)) ** 0.75 * (1.08 - 0.25 * t);
  const steps = 9;
  const wobble = Array.from({ length: steps + 1 }, () => 1 + (rand() - 0.5) * 0.12);
  const edge = (sign: number) => Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps; return [-1 + 2 * t, sign * half(t) * wobble[i]] as Pt; });
  const top = edge(-1), bottom = edge(1).reverse();
  const outline = [[-0.9, 0] as Pt, ...top, [1.05, 0] as Pt, ...bottom].map(bent);
  const midrib = Array.from({ length: 6 }, (_, i) => [-1.12 + i * 0.4, 0] as Pt).map(bent);
  const lit = [...top, [1.05, 0] as Pt, ...midrib.slice().reverse().map(([x]) => [x, 0] as Pt)].map(bent);
  const veins: Pt[][] = [];
  for (const t of [0.2, 0.38, 0.56, 0.74]) for (const side of [-1, 1]) {
    const x = -1 + 2 * t, reach = half(Math.min(1, t + 0.16));
    veins.push(([[x, 0], [x + 0.14, side * reach * 0.45], [x + 0.32, side * reach * 0.8]] as Pt[]).map(bent));
  }
  return { outline, lit, midrib, veins };
}

function leafPath(f: Frame, length: number, width: number, frill: number, rand: () => number) {
  const pts: Pt[] = [[length, 0]];
  for (let i = 1; i < 8; i += 1) { const t = 1 - i / 8, x = -length * 0.7 + t * length * 1.7; pts.push([x, -width * Math.sin(Math.PI * t) * (1 + (i % 2 ? frill : -frill) * rand())]); }
  pts.push([-length * 0.72, 0]);
  for (let i = 7; i >= 1; i -= 1) { const t = 1 - i / 8, x = -length * 0.7 + t * length * 1.7; pts.push([x, width * Math.sin(Math.PI * t) * (1 + (i % 2 ? frill : -frill) * rand())]); }
  return closed(f, pts);
}

const forms: Record<FoodForm, (f: Frame, p: Paint) => PlateShape[]> = {
  noodles(f, p) {
    // A heaped tangle, like the reference painting's Maggi: a lumpy silhouette, a shadow low on one side and light on the
    // other, then many curly strands wandering in every direction, densest in the middle, some
    // looping out past the edge.
    const base = shade(p.main, 0.3);
    const shapes = [
      paint(p, organic(f, 0, 0, 0.98, 0.93, 0.12, p.rand), base, 0.8, shade(p.main, -0.08)),
      flat(p, organic(f, 0.12, 0.14, 0.78, 0.72, 0.15, p.rand, 16), shade(p.main, 0.08), 0.55),
      flat(p, organic(f, -0.2, -0.22, 0.48, 0.42, 0.2, p.rand, 14), shade(p.main, 0.62), 0.55),
    ];
    const tones = [p.main, shade(p.main, 0.16), blend(p.main, "#e0503a", 0.3), p.accent, shade(p.main, 0.6)];
    const widths = [3.1, 2.9, 2.7, 2.3, 1.9];
    const strands: string[][] = tones.map(() => []);
    for (let i = 0; i < 290; i += 1) {
      const loose = i % 14 === 0;
      const start = p.rand() * TAU, r0 = loose ? 0.72 + p.rand() * 0.2 : Math.pow(p.rand(), 0.8) * 0.82;
      let x = Math.cos(start) * r0, y = Math.sin(start) * r0;
      let heading = p.rand() * TAU, bend = (p.rand() - 0.5) * 6;
      const pts: Pt[] = [[x, y]];
      const steps = loose ? 16 : 11 + Math.floor(p.rand() * 9);
      for (let k = 0; k < steps; k += 1) {
        // Curly: the bend drifts, so a strand curls one way, straightens, and curls back.
        bend = Math.max(-7, Math.min(7, bend + (p.rand() - 0.5) * 3));
        heading += bend * 0.11;
        x += Math.cos(heading) * 0.055; y += Math.sin(heading) * 0.055;
        const limit = loose ? 1.12 : 0.93;
        // Near the edge, curl back in (loose strands loop out a little further first).
        if (Math.hypot(x, y) > limit) { [x, y] = keepInside([x, y], limit); heading += Math.PI * 0.6; bend = -bend; }
        pts.push([x, y * 0.96]);
      }
      const tone = i % 17 === 16 ? 4 : i % 6 === 5 ? 3 : i % 5 === 4 ? 2 : i % 2;
      strands[tone].push(open(f, pts));
    }
    strands.forEach((parts, i) => shapes.push(...group(parts, (d) => line(p, d, tones[i], widths[i], i === 4 ? 0.7 : 1))));
    return shapes;
  },
  rice(f, p) {
    const shapes = [paint(p, blob(f, 0, 0, 1, 0.9, 0.09, p.rand, 14), blend(p.main, "#e6d6b2", 0.8), 1.2, "#a8916c")];
    const grain = units(f, 10), girth = units(f, 3.4);
    const grains = scatter(p.rand, 130, 0.88, grain * 0.62).map(([x, y]) => lens(f, x, y * 0.92, grain, girth, p.rand() * Math.PI));
    shapes.push(...group(grains, (d) => paint(p, d, p.main, 0.7, "#a8916c")));
    const specks = scatter(p.rand, 10, 0.75, grain).map(([x, y]) => ellipse(f, x, y, units(f, 1.6), units(f, 1.1), p.rand() * 3));
    shapes.push(...group(specks, (d) => flat(p, d, p.accent, 0.9)));
    shapes.push(line(p, open(f, arcPts(0, 0, 0.62, 0.55, 3.7, 4.7, 8)), PAPER, 1.6, 0.8));
    return shapes;
  },
  curry(f, p) {
    // A loose, flat pool that spreads out wider than it is tall, with a soft edge, a deeper colour
    // at the rim, a lighter sheen, and darker and lighter dots, as in the reference painting's sauce.
    const edge = lobes(0.24, p.rand);
    const shapes = [
      paint(p, organic(f, 0, 0, 1.18, 0.78, edge, p.rand), p.main, 1, shade(p.main, -0.22)),
      line(p, organic(f, 0, 0.02, 1.02, 0.65, 0.2, p.rand), shade(p.main, -0.16), 3.2, 0.45),
      flat(p, organic(f, -0.15, -0.1, 0.62, 0.36, 0.3, p.rand, 16), blend(p.main, "#f08a3c", 0.4), 0.45),
      line(p, open(f, arcPts(-0.1, -0.05, 0.7, 0.38, 3.5, 4.9, 10)), shade(p.main, 0.42), 1.8, 0.65),
    ];
    const dot = units(f, 3.4);
    // Mostly in a band near the rim, where the sauce shows around whatever sits on it.
    const dots: Pt[] = [];
    for (let i = 0; i < 34; i += 1) {
      const a = (i / 34) * TAU + p.rand() * 0.1, r = (i % 4 === 0 ? 0.45 + p.rand() * 0.3 : 0.74 + p.rand() * 0.14) * edge(a);
      dots.push([Math.cos(a) * 1.18 * r, Math.sin(a) * 0.78 * r]);
    }
    shapes.push(...group(dots.filter((_, i) => i % 3 !== 0).map(([x, y]) => ellipse(f, x, y, dot, dot)), (d) => paint(p, d, shade(p.main, -0.3), 0.8)));
    shapes.push(...group(dots.filter((_, i) => i % 3 === 0).map(([x, y]) => ellipse(f, x, y, dot * 0.8, dot * 0.8)), (d) => paint(p, d, p.accent, 0.7)));
    return shapes;
  },
  soup(f, p) {
    const shapes = [
      paint(p, ellipse(f, 0, 0, 1, 1), PAPER, 1.4, "#b9a789"),
      line(p, ellipse(f, 0, 0, 0.93, 0.93), "#3d63b8", 1.5, 0.75),
      paint(p, blob(f, 0, 0, 0.8, 0.8, 0.04, p.rand, 14), p.main, 1.2),
      line(p, open(f, arcPts(0, 0, 0.6, 0.6, 3.6, 4.7, 10)), shade(p.main, 0.4), 2, 0.75),
    ];
    const bits = scatter(p.rand, 7, 0.55, 0.22).map(([x, y]) => blob(f, x, y, 0.09, 0.07, 0.3, p.rand, 7));
    shapes.push(...group(bits, (d) => paint(p, d, p.accent, 0.9)));
    const rings = scatter(p.rand, 6, 0.6, 0.15).map(([x, y]) => ellipse(f, x, y, units(f, 3), units(f, 2.6)));
    shapes.push(...group(rings, (d) => line(p, d, shade(p.main, 0.35), 0.9, 0.8)));
    return shapes;
  },
  flatbread(f, p) {
    const shapes = [
      paint(p, blob(f, 0, 0, 1.05, 1.02, 0.05, p.rand, 16), p.main, 1.3),
      line(p, blob(f, 0, 0, 0.97, 0.94, 0.04, p.rand, 16), shade(p.main, -0.12), 2, 0.5),
    ];
    const spots = scatter(p.rand, 22, 0.86, 0.15).map(([x, y]) => blob(f, x, y, units(f, 3 + p.rand() * 5), units(f, 2.4 + p.rand() * 3), 0.5, p.rand, 7, p.rand() * 3));
    shapes.push(...group(spots, (d) => flat(p, d, p.accent, 0.85)));
    const blisters = scatter(p.rand, 9, 0.8, 0.2).map(([x, y]) => ellipse(f, x, y, units(f, 4.5), units(f, 3.5), p.rand() * 3));
    shapes.push(...group(blisters, (d) => line(p, d, shade(p.main, -0.2), 0.9, 0.7)));
    shapes.push(line(p, open(f, arcPts(0, 0, 0.7, 0.68, 3.6, 4.6, 10)), shade(p.main, 0.4), 1.6, 0.7));
    return shapes;
  },
  greens(f, p) {
    // A loose heap of broad, overlapping leaves (salad, spinach, colocasia for patra, herbs): a darker
    // layer underneath so the gaps read as more leaves, a ring of leaves lying at uneven angles and
    // spacing, then a few on top towards the middle. Each in its own green, with a midrib and veins.
    const tones = [p.main, shade(p.main, 0.18), p.accent, blend(p.main, p.accent, 0.5), blend(p.main, "#a9c94e", 0.35)];
    const shapes: PlateShape[] = [flat(p, organic(f, 0, 0, 0.92, 0.88, 0.14, p.rand, 16), shade(blend(p.main, p.accent, 0.6), -0.1), 0.95)];
    const leaves: { at: Pt; length: number; width: number; turn: number; tone: number }[] = [];
    const ring = 9, start = p.rand() * TAU;
    for (let i = 0; i < ring; i += 1) {
      const a = start + (i / ring) * TAU + (p.rand() - 0.5) * 0.45, r = 0.55 + p.rand() * 0.1, length = 0.42 + p.rand() * 0.1;
      leaves.push({ at: [Math.cos(a) * r, Math.sin(a) * r], length, width: 0.7 + p.rand() * 0.14, turn: a + (p.rand() - 0.5) * 1.2, tone: (i * 3) % tones.length });
    }
    for (const [x, y] of scatter(p.rand, 5, 0.36, 0.24)) {
      leaves.push({ at: [x, y], length: 0.38 + p.rand() * 0.08, width: 0.7 + p.rand() * 0.12, turn: p.rand() * TAU, tone: Math.floor(p.rand() * tones.length) });
    }
    for (const leaf of leaves) {
      const lf = inner(f, leaf.at, leaf.length, (leaf.turn * 180) / Math.PI);
      const fill = tones[leaf.tone];
      const drawn = broadLeaf(leaf.width, (p.rand() - 0.5) * 0.3, p.rand);
      shapes.push(paint(p, closed(lf, drawn.outline), fill, 1.1));
      shapes.push(flat(p, closed(lf, drawn.lit), shade(fill, 0.22), 0.55));
      // Each leaf's veins right after it, so a leaf on top covers the veins of the one beneath.
      shapes.push(line(p, [drawn.midrib, ...drawn.veins].map((vein) => open(lf, vein)).join(""), shade(fill, 0.45), 1, 0.85));
    }
    return shapes;
  },
  mound(f, p) {
    const spiral = Array.from({ length: 30 }, (_, i) => { const t = i / 29, a = t * TAU * 2.1, r = 0.68 - t * 0.6; return [Math.cos(a) * r, Math.sin(a) * r * 0.86] as Pt; });
    const shapes = [
      paint(p, blob(f, 0, 0, 1, 0.86, 0.08, p.rand, 14), p.main, 1.3),
      line(p, open(f, spiral), shade(p.main, -0.16), 1.9, 0.8),
      line(p, open(f, spiral.map(([x, y]) => [x - 0.04, y - 0.05] as Pt)), shade(p.main, 0.4), 1.2, 0.8),
    ];
    const dots = scatter(p.rand, 7, 0.6, 0.18).map(([x, y]) => ellipse(f, x, y, units(f, 2.6), units(f, 2.2), p.rand() * 3));
    shapes.push(...group(dots, (d) => paint(p, d, p.accent, 0.7)));
    return shapes;
  },
  pieces(f, p) {
    // Three pieces fanned around the middle, as in the reference painting, leaving room for a garnish there.
    return [
      ...slab(inner(f, [-0.5, 0.04], 0.53, 10 + (p.rand() - 0.5) * 12), p),
      ...slab(inner(f, [0.12, 0.52], 0.5, -16 + (p.rand() - 0.5) * 12), p),
      ...slab(inner(f, [0.44, -0.42], 0.54, -36 + (p.rand() - 0.5) * 12), p),
    ];
  },
  fillet(f, p) {
    // One piece alone has to carry the plate: drawn larger, sitting in a little of its own golden
    // pan juice that shows below and beside it, with a few oil beads, and a light glaze streak on top.
    const juice = blend(p.main, "#e57c36", 0.3);
    const beads = scatter(p.rand, 16, 1, 0.15).filter(([, y]) => y > 0.4)
      .map(([x, y]) => ellipse(f, x * 0.95, 0.3 + y * 0.42, units(f, 2.2 + p.rand() * 1.4), units(f, 1.8 + p.rand()), p.rand() * 3));
    return [
      paint(p, organic(f, 0, 0.3, 1.02, 0.5, 0.3, p.rand, 20), juice, 0.7, shade(juice, -0.2), 0.8),
      line(p, open(f, arcPts(0, 0.3, 0.86, 0.38, 0.7, 2.4, 12)), shade(juice, 0.4), 1.3, 0.55),
      ...group(beads, (d) => paint(p, d, shade(juice, 0.6), 0.5, shade(juice, -0.1), 0.95)),
      ...slab(inner(f, [-0.04, -0.04], 1.06, 0), p, 0.4),
      line(p, open(f, [[-0.62, 0.06], [-0.1, -0.02], [0.45, 0], [0.7, 0.08]]), shade(p.main, 0.6), 2.2, 0.5),
    ];
  },
  fish(f, p) {
    const body: Pt[] = [[-1.05, 0.02], [-0.85, -0.3], [-0.45, -0.46], [0, -0.48], [0.45, -0.34], [0.8, -0.12], [0.86, 0], [0.8, 0.12], [0.45, 0.32], [0, 0.45], [-0.45, 0.4], [-0.85, 0.26]];
    const tail = `M${xy(at(f, [0.78, 0]))}L${xy(at(f, [1.32, -0.46]))}Q${xy(at(f, [1.16, 0]))} ${xy(at(f, [1.32, 0.46]))}Z`;
    const fin = closed(f, [[-0.2, -0.44], [0.05, -0.66], [0.35, -0.6], [0.4, -0.36]]);
    const scores: string[] = [];
    for (const x of [-0.25, 0.05, 0.35]) scores.push(open(f, [[x - 0.1, -0.3], [x + 0.02, 0], [x - 0.1, 0.3]]));
    const rays: string[] = [];
    for (const t of [-0.28, 0, 0.28]) rays.push(open(f, [[0.92, 0], [1.22, t]]));
    for (const t of [0, 0.15, 0.3]) rays.push(open(f, [[0 + t, -0.46], [0.08 + t, -0.6]]));
    return [
      paint(p, tail, shade(p.main, -0.12), 1.3),
      paint(p, fin, shade(p.main, -0.12), 1.2),
      paint(p, closed(f, body), p.main, 1.4),
      line(p, closed(f, body.map(([x, y]) => [x * 0.9, y * 0.82] as Pt)), shade(p.main, 0.34), 1.6, 0.7),
      line(p, open(f, arcPts(-0.62, 0, 0.18, 0.34, -1.2, 1.2, 8)), p.accent, 1.8, 0.9),
      ...group(scores, (d) => line(p, d, p.accent, 2, 0.9)),
      ...group(rays, (d) => line(p, d, shade(p.main, -0.35), 0.9, 0.7)),
      paint(p, ellipse(f, -0.78, -0.1, 0.09, 0.09), PAPER, 0.9, "#3b3027"),
      flat(p, ellipse(f, -0.78, -0.1, 0.045, 0.045), "#3b3027"),
    ];
  },
  egg(f, p) {
    const white = blob(f, 0, 0, 1, 0.88, 0.14, p.rand, 18);
    const lace = [0.3, 1.9, 3.4, 4.9].map((a) => open(f, arcPts(0, 0, 0.92, 0.8, a, a + 0.8, 6)));
    const pepper = scatter(p.rand, 9, 0.7, 0.14).map(([x, y]) => ellipse(f, x, y, units(f, 1.2), units(f, 1)));
    return [
      paint(p, white, PAPER, 1.2, "#cdb48d"),
      ...group(lace, (d) => line(p, d, "#d6a052", 2.8, 0.8)),
      paint(p, ellipse(f, 0.12, -0.06, 0.36, 0.34), p.main, 1.3),
      line(p, open(f, arcPts(0.12, -0.06, 0.24, 0.22, 3.5, 4.6, 6)), "#fff4d4", 2, 0.9),
      ...group(pepper, (d) => flat(p, d, p.accent, 0.9)),
    ];
  },
  bread(f, p) {
    const crust: Pt[] = [[-0.74, 0.82], [0, 0.84], [0.74, 0.82], [0.8, 0.2], [0.8, -0.3], [0.98, -0.7], [0.55, -1], [0, -0.86], [-0.55, -1], [-0.98, -0.7], [-0.8, -0.3], [-0.8, 0.2]];
    const crumb = crust.map(([x, y]) => [x * 0.84, y * 0.84 + 0.02] as Pt);
    const pores = scatter(p.rand, 22, 0.6, 0.14).map(([x, y]) => ellipse(f, x, y * 1.1 - 0.05, units(f, 1.6 + p.rand() * 1.6), units(f, 1.2 + p.rand()), p.rand() * 3));
    return [
      paint(p, closed(f, crust), p.accent, 1.4),
      paint(p, closed(f, crumb), p.main, 0.8, shade(p.main, -0.15)),
      ...group(pores, (d) => flat(p, d, shade(p.main, -0.14), 0.9)),
      line(p, open(f, [[-0.5, -0.55], [0, -0.48], [0.5, -0.55]]), shade(p.main, 0.4), 1.3, 0.7),
    ];
  },
  dumplings(f, p) {
    const shapes: PlateShape[] = [];
    const spots: Pt[] = [[-0.48, -0.3], [0.48, -0.28], [0, 0.42], [0.02, -0.02]];
    for (const [x, y] of spots.slice(0, 3 + Math.round(p.rand()))) {
      const d = inner(f, [x, y], 0.44, p.rand() * 40);
      shapes.push(paint(p, blob(d, 0, 0, 1, 0.94, 0.05, p.rand, 12), p.main, 1.3));
      const pleats = Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU;
        return open(d, [[Math.cos(a) * 0.82, Math.sin(a) * 0.78], [Math.cos(a + 0.35) * 0.45, Math.sin(a + 0.35) * 0.42], [0, -0.04]]);
      });
      shapes.push(...group(pleats, (path) => line(p, path, shade(p.main, -0.25), 1, 0.85)));
      shapes.push(paint(p, ellipse(d, 0, -0.04, 0.13, 0.11), shade(p.main, -0.05), 0.8));
    }
    const flecks = scatter(p.rand, 8, 0.9, 0.2).map(([x, y]) => lens(f, x, y, units(f, 3), units(f, 1.2), p.rand() * 3));
    shapes.push(...group(flecks, (d) => flat(p, d, p.accent, 0.9)));
    return shapes;
  },
  sticks(f, p) {
    const shapes: PlateShape[] = [];
    const half = units(f, 6.5);
    const lights: string[] = [];
    for (let i = 0; i < 10; i += 1) {
      const layer = i % 2, t = (layer ? 0.5 : -0.4) + (p.rand() - 0.5) * 0.5;
      const cx = (p.rand() - 0.5) * 0.6, cy = (i - 4.5) * 0.12 + (p.rand() - 0.5) * 0.08, len = 0.5 + p.rand() * 0.25;
      const stick = inner(f, [cx, cy], 1, (t * 180) / Math.PI);
      shapes.push(paint(p, roundedRect(stick, len, half, half * 0.5), shade(p.main, (p.rand() - 0.5) * 0.12), 1.1));
      lights.push(open(stick, [[-len * 0.8, -half * 0.4], [len * 0.7, -half * 0.4]]));
    }
    shapes.push(...group(lights, (d) => line(p, d, shade(p.main, 0.4), 1.1, 0.75)));
    return shapes;
  },
  cake(f, p) {
    // A slice in three-quarter view: frosted top, sponge side with a cream layer, a berry on top.
    const top: Pt[] = [[-1, -0.08], [0.6, -0.62], [1, -0.32]];
    const side: Pt[] = [[-1, -0.08], [1, -0.32], [1, 0.5], [-1, 0.56]];
    const poly = (pts: Pt[]) => `M${pts.map((pt) => xy(at(f, pt))).join("L")}Z`;
    return [
      paint(p, poly(side), p.main, 1.4),
      paint(p, poly([[-1, 0.2], [1, 0.06], [1, 0.2], [-1, 0.32]]), p.accent, 0.8),
      paint(p, poly(top), p.accent, 1.4),
      line(p, open(f, Array.from({ length: 11 }, (_, i) => [-0.95 + i * 0.19, -0.06 - i * 0.024 + (i % 2 ? 0.05 : 0)] as Pt)), shade(p.accent, -0.15), 1.6, 0.9),
      paint(p, ellipse(f, 0.62, -0.42, 0.15, 0.14), foodColours.berry, 1.1),
      line(p, open(f, [[0.58, -0.47], [0.64, -0.5]]), PAPER, 1.4, 0.9),
    ];
  },
  fruit(f, p) {
    return [
      paint(p, blob(f, 0, 0, 0.74, 0.72, 0.06, p.rand, 12), p.main, 1.4),
      line(p, open(f, arcPts(0, 0, 0.5, 0.48, 3.5, 4.6, 8)), shade(p.main, 0.45), 2.2, 0.85),
      line(p, open(f, [[0, -0.6], [0.04, -0.78], [0.1, -0.9]]), "#6b4a2e", 2, 0.95),
      paint(p, leafPath(inner(f, [0.32, -0.8], 0.42, -25), 0.62, 0.34, 0, p.rand), p.accent, 1.1),
      line(p, open(inner(f, [0.32, -0.8], 0.42, -25), [[-0.4, 0], [0.5, 0]]), shade(p.accent, 0.4), 0.9, 0.8),
    ];
  },
  slices(f, p) {
    const shapes: PlateShape[] = [];
    for (let i = 0; i < 3; i += 1) {
      const x = (i - 1) * 0.52, y = (i % 2 ? 0.12 : -0.1);
      shapes.push(paint(p, ellipse(f, x, y, 0.44, 0.44), p.main, 1.2));
      shapes.push(line(p, ellipse(f, x, y, 0.32, 0.32), shade(p.main, 0.3), 1.2, 0.8));
      const seeds = Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * TAU + i; return lens(f, x + Math.cos(a) * 0.19, y + Math.sin(a) * 0.19, 0.1, 0.05, a); });
      shapes.push(...group(seeds, (d) => flat(p, d, p.accent, 0.9)));
    }
    return shapes;
  },
  wheel(f, p) {
    // A citrus wheel, like the lime at the centre of the reference painting: rind, pith, juicy segments.
    const segments: string[] = [];
    const juice: string[] = [];
    const count = 9;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * TAU, half = Math.PI / count - 0.07;
      segments.push(closed(f, [
        [Math.cos(a) * 0.13, Math.sin(a) * 0.13],
        ...arcPts(0, 0, 0.8, 0.8, a - half, a + half, 4).map(([x, y], k, all) => (k === 0 || k === all.length - 1 ? [x * 0.96, y * 0.96] : [x, y]) as Pt),
      ]));
      for (const off of [-0.25, 0.25]) juice.push(open(f, [[Math.cos(a + half * off) * 0.32, Math.sin(a + half * off) * 0.32], [Math.cos(a + half * off) * 0.62, Math.sin(a + half * off) * 0.62]]));
    }
    return [
      paint(p, ellipse(f, 0, 0, 1, 1), p.accent, 1.4),
      paint(p, ellipse(f, 0, 0, 0.9, 0.9), shade(p.main, 0.72), 0.6, shade(p.main, -0.1)),
      ...group(segments, (d) => paint(p, d, p.main, 0.7, shade(p.main, -0.22))),
      ...group(juice, (d) => line(p, d, shade(p.main, 0.45), 1, 0.85)),
      flat(p, ellipse(f, 0, 0, 0.1, 0.1), shade(p.main, 0.6)),
    ];
  },
  peas(f, p) {
    const r = units(f, 5.6);
    // Fewer, spread mostly round the edge of the dish so they sit around and between the other foods.
    const count = Math.min(16, Math.round(4 * (f.s / BASE) ** 2) + 3);
    const spots = scatter(p.rand, count * 3, 1, r * 3).filter(([x, y]) => Math.hypot(x, y) > 0.42 || p.rand() < 0.2).slice(0, count);
    return [
      ...group(spots.map(([x, y]) => ellipse(f, x + r * 0.25, y + r * 0.3, r, r)), (d) => flat(p, d, "#5b4a3a", 0.18)),
      ...group(spots.map(([x, y]) => ellipse(f, x, y, r, r)), (d) => paint(p, d, p.main, 0.9)),
      ...group(spots.map(([x, y]) => open(f, arcPts(x, y, r * 0.66, r * 0.66, 0.1, 1.7, 5))), (d) => line(p, d, p.accent, 1.2, 0.55)),
      ...group(spots.map(([x, y]) => ellipse(f, x - r * 0.35, y - r * 0.35, r * 0.28, r * 0.24)), (d) => flat(p, d, PAPER, 0.95)),
    ];
  },
  diced(f, p) {
    const h = units(f, 5);
    const count = Math.min(24, Math.round(10 * (f.s / BASE) ** 2) + 4);
    const spots = scatter(p.rand, count, 1, h * 2.8);
    const cube = ([x, y]: Pt, t: number) => roundedRect(inner(f, [x, y], 1, (t * 180) / Math.PI), h, h * 0.9, h * 0.35);
    const turns = spots.map(() => p.rand() * 1.5);
    return [
      ...group(spots.filter((_, i) => i % 2 === 0).map((pt, i) => cube(pt, turns[i * 2])), (d) => paint(p, d, p.main, 0.9)),
      ...group(spots.filter((_, i) => i % 2 === 1).map((pt, i) => cube(pt, turns[i * 2 + 1])), (d) => paint(p, d, p.accent, 0.9)),
      ...group(spots.map(([x, y]) => open(f, [[x - h * 0.55, y - h * 0.5], [x + h * 0.3, y - h * 0.6]])), (d) => line(p, d, PAPER, 1, 0.75)),
    ];
  },
  herbs(f, p) {
    const r = units(f, 11);
    const count = Math.min(12, Math.round(5 * (f.s / BASE) ** 1.4) + 2);
    const spots = scatter(p.rand, count, 1, r * 2.4);
    const leaves: string[] = [], veins: string[] = [], stems: string[] = [];
    for (const [x, y] of spots) {
      const t = p.rand() * TAU;
      // A three-lobed, toothed leaf like coriander.
      leaves.push(closed(f, Array.from({ length: 30 }, (_, k) => {
        const a = (k / 30) * TAU, rr = r * (0.55 + 0.45 * Math.abs(Math.cos(1.5 * a))) * (1 + 0.07 * Math.cos(15 * a));
        return [x + Math.cos(a + t) * rr, y + Math.sin(a + t) * rr] as Pt;
      })));
      for (let k = 0; k < 3; k += 1) { const a = t + (k / 3) * TAU; veins.push(open(f, [[x, y], [x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75]])); }
      const back = t + Math.PI / 3;
      stems.push(open(f, [[x, y], [x + Math.cos(back) * r * 1.1, y + Math.sin(back) * r * 1.1], [x + Math.cos(back + 0.3) * r * 1.6, y + Math.sin(back + 0.3) * r * 1.6]]));
    }
    return [
      ...group(stems, (d) => line(p, d, shade(p.main, -0.15), 1.1, 0.9)),
      ...group(leaves, (d) => paint(p, d, p.main, 0.9)),
      ...group(veins, (d) => line(p, d, shade(p.main, 0.4), 0.8, 0.85)),
      ...group(spots.map(([x, y]) => ellipse(f, x, y, r * 0.12, r * 0.12)), (d) => flat(p, d, p.accent, 0.9)),
    ];
  },
  slivers(f, p) {
    const r = units(f, 16), w = units(f, 6.2);
    const count = Math.min(10, Math.round(4 * (f.s / BASE) ** 1.4) + 2);
    const spots = scatter(p.rand, count, 1, r * 1.6);
    const shadows: string[] = [], bodies: string[] = [], skins: string[] = [], streaks: string[] = [];
    for (const [x, y] of spots) {
      const a = p.rand() * TAU, span = 1.1 + p.rand() * 0.4, ox = x - Math.cos(a) * r, oy = y - Math.sin(a) * r;
      const outer = arcPts(ox, oy, r, r, a - span / 2, a + span / 2, 7), innerArc = arcPts(ox, oy, r - w, r - w, a + span / 2, a - span / 2, 7);
      bodies.push(closed(f, [...outer, ...innerArc]));
      shadows.push(closed(f, [...outer, ...innerArc].map(([px, py]) => [px + w * 0.3, py + w * 0.4] as Pt)));
      skins.push(open(f, arcPts(ox, oy, r - w * 0.12, r - w * 0.12, a - span * 0.42, a + span * 0.42, 6)));
      streaks.push(open(f, arcPts(ox, oy, r - w * 0.55, r - w * 0.55, a - span * 0.32, a + span * 0.32, 6)));
    }
    return [
      ...group(shadows, (d) => flat(p, d, "#5b4a3a", 0.15)),
      ...group(bodies, (d) => paint(p, d, p.main, 0.9)),
      ...group(skins, (d) => line(p, d, p.accent, 1, 0.8)),
      ...group(streaks, (d) => line(p, d, shade(p.main, 0.6), 0.9, 0.9)),
    ];
  },
};

// How far each form reaches from its centre, in form radii, so placement keeps it on the plate.
const reachOf: Record<FoodForm, number> = {
  noodles: 1.05, rice: 1, curry: 1.3, soup: 1.02, flatbread: 1.08, greens: 1.15, mound: 1.05,
  pieces: 1.15, fillet: 1.2, fish: 1.4, egg: 1.1, bread: 1.22, dumplings: 1, sticks: 1.15, cake: 1.16, fruit: 1.05,
  slices: 1, wheel: 1, peas: 1.05, diced: 1.06, herbs: 1.1, slivers: 1.05,
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const garnishForms = new Set<FoodForm>(["wheel", "peas", "diced", "herbs", "slivers"]);
// How far the dish should reach from the centre, in food units. The shared plate draws food at 0.88,
// so this is about 119 of the plate's 133-unit white centre, as far as the reference painting's dish
// reaches. A dish laid out like that painting (the replay's) already reaches it and is left as it is.
const FILL_REACH = 135;
const MAX_FILL = 1.4;
// The usual reach of a form, for fitting, where the worst case above would understate the dish: a
// sauce's lobes, a slice's corners and a fish's tail rarely all point outwards.
const fitReachOf: Record<FoodForm, number> = { ...reachOf, curry: 1.12, bread: 1.08, greens: 1.06, fish: 1.22, fillet: 1.1, sticks: 1.05, cake: 1.05 };
// An enlarged dish uses the true worst case for a sauce, whose lobes can reach 1.46 sideways, so a
// sauce grown to fill the plate never touches the rim. Dishes drawn at their own size keep 1.3, so the
// replay's dishes are placed exactly as before.
const enlargedReachOf: Record<FoodForm, number> = { ...reachOf, curry: 1.46 };

// How much to enlarge the whole dish, sizes and offsets alike, so a small composition fills the
// plate the way the reference painting does. Only the bases and mains count; garnish is scattered.
export function fillScale(elements: FoodElement[]) {
  const solid = elements.filter((element) => forms[element.form] && !garnishForms.has(element.form));
  if (!solid.length) return 1;
  const reach = Math.max(...solid.map((element) => {
    const size = clamp(element.size, MIN_SIZE, MAX_SIZE);
    return Math.hypot(clamp(element.x, 0, 400) - CENTRE, clamp(element.y, 0, 400) - CENTRE) + BASE * size * fitReachOf[element.form];
  }));
  return clamp(FILL_REACH / reach, 1, MAX_FILL);
}

// Draws the chosen elements back to front. Unknown forms or colours are skipped; a small dish is
// enlarged to fill the plate; sizes and positions are pulled in so nothing spills over the rim.
export function drawElements(elements: FoodElement[]): PlateShape[] {
  const shapes: PlateShape[] = [];
  const fill = fillScale(elements.slice(0, 10));
  elements.slice(0, 10).forEach((element, index) => {
    const draw = forms[element.form];
    const main = foodColours[element.main];
    const accent = foodColours[element.accent];
    if (!draw || !main || !accent) return;
    const extent = (fill > 1 ? enlargedReachOf : reachOf)[element.form];
    const size = clamp(clamp(element.size, MIN_SIZE, MAX_SIZE) * fill, MIN_SIZE, Math.min(MAX_SIZE * MAX_FILL, FOOD_RADIUS / (BASE * extent)));
    const reach = Math.max(0, FOOD_RADIUS - BASE * size * extent);
    let dx = (clamp(element.x, 0, 400) - CENTRE) * fill, dy = (clamp(element.y, 0, 400) - CENTRE) * fill;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) { dx = (dx / distance) * reach; dy = (dy / distance) * reach; }
    const frame: Frame = { cx: CENTRE + dx, cy: CENTRE + dy, s: BASE * size, rot: clamp(element.rotation, -360, 360) };
    const rand = rng(index * 7919 + element.form.length * 104729 + Math.round(element.x * 31 + element.y));
    shapes.push(...draw(frame, { main, accent, id: element.component_id, rand, k: clamp(Math.sqrt(size), 0.75, 1.2) }));
  });
  return shapes;
}
