import type { PlateShape } from "../lib/live-types.ts";

// Authored food drawings for the shared plate, in the table's embroidered style: flat fills, a soft
// ink outline, and running-stitch texture. Claude chooses forms, colours and placement; this file
// draws them. The output is ordinary PlateShape path data, so validation, the renderer and saved
// plates are unchanged. Drawing here instead of asking the model for raw SVG paths makes a plate
// arrive in seconds rather than about 45, and look the same quality every time.

export const foodForms = {
  noodles: "a nest of noodles or pasta",
  rice: "a mound of rice or grains",
  curry: "a pool of curry, stew, sauce, dal or gravy",
  soup: "a bowl of soup or broth",
  fish: "a whole fish",
  fillet: "a piece of meat, chicken, fish fillet, tofu or paneer",
  egg: "a fried egg",
  flatbread: "a round flatbread, roti, tortilla, dosa, crepe or pancake",
  bread: "a slice of bread or toast",
  dumplings: "several dumplings, momos or buns",
  greens: "leafy greens, herbs or salad leaves",
  diced: "small pieces scattered: peas, diced carrot, beans, corn, chopped vegetables",
  slices: "round slices: tomato, cucumber, banana, lemon, onion rings",
  sticks: "sticks or wedges: fries, carrot sticks, spring rolls",
  cake: "a slice of cake, pie or sweet",
  fruit: "a whole round fruit, potato or onion",
  mound: "any other heap: mashed potato, porridge, halwa, salad, a sweet",
} as const;
export type FoodForm = keyof typeof foodForms;
export const foodFormKeys = Object.keys(foodForms) as FoodForm[];

// Named colours keep every plate in one warm palette and spare the model from inventing hex codes.
export const foodColours = {
  noodle_yellow: "#efcf7a", wheat: "#e2bf86", golden_fried: "#d99a3e", toast_brown: "#b9773a", dark_crust: "#7a4a22",
  rice_white: "#f6f1e4", cream: "#efe3c8", curry_orange: "#d9823b", turmeric: "#e2a72e", tomato_red: "#c8473a",
  chili_red: "#a8322b", carrot_orange: "#e07a3c", leaf_green: "#6a9a4b", pea_green: "#8fbf5a", herb_dark_green: "#3f6b30",
  aubergine: "#6b3f5e", salmon_pink: "#e59a7f", chocolate: "#5b3a29", berry: "#9b2f4f", lime: "#b9cf5a",
  coconut: "#fbf3e3", egg_yolk: "#f2b632", soy_brown: "#6b4226", broth_gold: "#e9c27a",
} as const;
export type FoodColour = keyof typeof foodColours;
export const foodColourKeys = Object.keys(foodColours) as FoodColour[];

export type FoodElement = {
  component_id: string;
  form: FoodForm;
  x: number; // centre on the 400 × 400 plate
  y: number;
  size: number; // 0.6 to 1.6; 1 is about a quarter of the plate across
  rotation: number; // degrees
  main: FoodColour;
  accent: FoodColour;
};

const INK = "#3b3027";
const CENTRE = 200;
const FOOD_RADIUS = 150;
const BASE = 52; // radius of a size-1 form, in plate units

type Pt = [number, number];
type Frame = { cx: number; cy: number; s: number; rot: number };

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
const place = (f: Frame, [x, y]: Pt): Pt => {
  const a = (f.rot * Math.PI) / 180;
  return [n(f.cx + (x * Math.cos(a) - y * Math.sin(a)) * f.s), n(f.cy + (x * Math.sin(a) + y * Math.cos(a)) * f.s)];
};

// A closed, smooth, slightly wobbly outline through jittered points on an ellipse.
function blobPath(f: Frame, ox: number, oy: number, rx: number, ry: number, wobble: number, rand: () => number, count = 10, tilt = 0) {
  const pts: Pt[] = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + tilt;
    const k = 1 + (rand() - 0.5) * wobble;
    pts.push(place(f, [ox + Math.cos(a) * rx * k, oy + Math.sin(a) * ry * k]));
  }
  return smoothClosed(pts);
}
function smoothClosed(pts: Pt[]) {
  const len = pts.length;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < len; i += 1) {
    const p0 = pts[(i - 1 + len) % len], p1 = pts[i], p2 = pts[(i + 1) % len], p3 = pts[(i + 2) % len];
    const c1: Pt = [n(p1[0] + (p2[0] - p0[0]) / 6), n(p1[1] + (p2[1] - p0[1]) / 6)];
    const c2: Pt = [n(p2[0] - (p3[0] - p1[0]) / 6), n(p2[1] - (p3[1] - p1[1]) / 6)];
    d += `C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  }
  return `${d}Z`;
}
// Running stitch along a polyline (local coordinates): short dashes with gaps, as embroidered.
function stitches(f: Frame, line: Pt[], dash = 5, gap = 3.5) {
  const out: string[] = [];
  let carry = 0;
  let drawing = true;
  for (let i = 0; i < line.length - 1 && out.length < 60; i += 1) {
    const [x0, y0] = line[i], [x1, y1] = line[i + 1];
    const segment = Math.hypot(x1 - x0, y1 - y0) * f.s;
    if (!segment) continue;
    let at = 0;
    while (at < segment && out.length < 60) {
      const step = Math.min((drawing ? dash : gap) - carry, segment - at);
      if (drawing) {
        const a = place(f, [x0 + ((x1 - x0) * at) / segment, y0 + ((y1 - y0) * at) / segment]);
        const b = place(f, [x0 + ((x1 - x0) * (at + step)) / segment, y0 + ((y1 - y0) * (at + step)) / segment]);
        out.push(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`);
      }
      at += step;
      carry += step;
      if (carry >= (drawing ? dash : gap) - 1e-6) { carry = 0; drawing = !drawing; }
    }
  }
  return out.join("");
}
const wave = (x0: number, x1: number, y: number, amp: number, waves: number, phase = 0): Pt[] =>
  Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return [x0 + (x1 - x0) * t, y + Math.sin(t * Math.PI * 2 * waves + phase) * amp] as Pt;
  });
const arc = (rx: number, ry: number, from: number, to: number, ox = 0, oy = 0): Pt[] =>
  Array.from({ length: 16 }, (_, i) => {
    const a = from + ((to - from) * i) / 15;
    return [ox + Math.cos(a) * rx, oy + Math.sin(a) * ry] as Pt;
  });

type Paint = { main: string; accent: string; id: string; rand: () => number };
const solid = (p: Paint, d: string, fill: string, width = 2.2, opacity = 1): PlateShape =>
  ({ component_id: p.id, d, fill, stroke: INK, stroke_width: width, opacity });
const thread = (p: Paint, d: string, colour: string, width = 1.6, opacity = 0.95): PlateShape =>
  ({ component_id: p.id, d, fill: "none", stroke: colour, stroke_width: width, opacity });
const spot = (p: Paint, d: string, colour: string, opacity = 0.9): PlateShape =>
  ({ component_id: p.id, d, fill: colour, stroke: "none", stroke_width: 0, opacity });

// Each form draws in local units around (0,0) with a radius near 1 × BASE.
const forms: Record<FoodForm, (f: Frame, p: Paint) => PlateShape[]> = {
  noodles(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE, BASE * 0.9, 0.18, p.rand, 12), p.main)];
    for (let i = 0; i < 9; i += 1) {
      const y = -BASE * 0.72 + (i * BASE * 1.44) / 8;
      const half = Math.sqrt(Math.max(0, 1 - (y / (BASE * 0.95)) ** 2)) * BASE * 0.82;
      shapes.push(thread(p, stitches(f, wave(-half, half, y + (p.rand() - 0.5) * 4, 5 + p.rand() * 3, 1.5 + p.rand() * 1.5, p.rand() * 6), 10, 1.5), i % 3 ? p.accent : "#fbf3e3", 2.4, 0.95));
    }
    return shapes;
  },
  rice(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE, BASE * 0.85, 0.22, p.rand, 12), p.main)];
    for (let i = 0; i < 22; i += 1) {
      const a = p.rand() * Math.PI * 2, r = Math.sqrt(p.rand()) * BASE * 0.75;
      const c: Pt = [Math.cos(a) * r, Math.sin(a) * r], t = p.rand() * Math.PI;
      shapes.push(thread(p, stitches(f, [[c[0] - Math.cos(t) * 3, c[1] - Math.sin(t) * 3], [c[0] + Math.cos(t) * 3, c[1] + Math.sin(t) * 3]], 7, 1), p.accent, 1.4, 0.8));
    }
    return shapes;
  },
  curry(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE * 1.05, BASE * 0.85, 0.3, p.rand, 11), p.main, 2)];
    shapes.push(thread(p, stitches(f, arc(BASE * 0.6, BASE * 0.45, 0.4, 4.6), 5, 3), p.accent, 1.8));
    for (let i = 0; i < 6; i += 1) {
      const a = p.rand() * Math.PI * 2, r = BASE * (0.2 + p.rand() * 0.55);
      shapes.push(spot(p, blobPath(f, Math.cos(a) * r, Math.sin(a) * r, 3.2, 3.2, 0.2, p.rand, 6), p.accent, 0.75));
    }
    return shapes;
  },
  soup(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE, BASE, 0.05, p.rand, 14), "#f6f1e4", 2.4)];
    shapes.push(solid(p, blobPath(f, 0, 0, BASE * 0.78, BASE * 0.78, 0.08, p.rand, 12), p.main, 1.4));
    shapes.push(thread(p, stitches(f, arc(BASE * 0.89, BASE * 0.89, 0, Math.PI * 2), 4, 3), "#c98e2b", 1.4, 0.8));
    for (let i = 0; i < 5; i += 1) {
      const a = p.rand() * Math.PI * 2, r = BASE * p.rand() * 0.5;
      shapes.push(solid(p, blobPath(f, Math.cos(a) * r, Math.sin(a) * r, 5, 4, 0.3, p.rand, 7), p.accent, 1));
    }
    return shapes;
  },
  fish(f, p) {
    const body = solid(p, blobPath(f, -4, 0, BASE * 0.95, BASE * 0.48, 0.08, p.rand, 12), p.main, 2.4);
    const tail = solid(p, `M${place(f, [BASE * 0.78, 0]).join(" ")}L${place(f, [BASE * 1.25, -BASE * 0.38]).join(" ")}Q${place(f, [BASE * 1.08, 0]).join(" ")} ${place(f, [BASE * 1.25, BASE * 0.38]).join(" ")}Z`, p.main, 2.2);
    const shapes = [tail, body];
    shapes.push(thread(p, stitches(f, arc(BASE * 0.42, BASE * 0.42, -1.2, 1.2, -BASE * 0.42, 0), 4, 2.5), p.accent, 1.8));
    for (let row = -1; row <= 1; row += 1) shapes.push(thread(p, stitches(f, wave(-BASE * 0.25, BASE * 0.6, row * BASE * 0.16, 3, 3), 4, 3), p.accent, 1.5, 0.85));
    shapes.push(spot(p, blobPath(f, -BASE * 0.68, -BASE * 0.1, 3.4, 3.4, 0, p.rand, 6), INK, 1));
    return shapes;
  },
  fillet(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE, BASE * 0.62, 0.2, p.rand, 10), p.main, 2.4)];
    for (let i = -2; i <= 2; i += 1) {
      const reach = BASE * 0.42 * Math.sqrt(Math.max(0.15, 1 - (i / 2.6) ** 2));
      shapes.push(thread(p, stitches(f, [[i * 15 - 9, -reach], [i * 15 + 9, reach]], 6, 3), p.accent, 2.4, 0.85));
    }
    return shapes;
  },
  egg(f, p) {
    return [
      solid(p, blobPath(f, 0, 0, BASE, BASE * 0.8, 0.35, p.rand, 9), "#fbf7ee", 2),
      solid(p, blobPath(f, BASE * 0.08, -BASE * 0.05, BASE * 0.34, BASE * 0.32, 0.06, p.rand, 8), p.main, 1.8),
      thread(p, stitches(f, arc(BASE * 0.2, BASE * 0.18, 3.6, 4.7, BASE * 0.08, -BASE * 0.05), 3, 2), "#fbf3e3", 1.6),
    ];
  },
  flatbread(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE * 1.1, BASE * 1.05, 0.08, p.rand, 14), p.main, 2)];
    shapes.push(thread(p, stitches(f, arc(BASE * 0.92, BASE * 0.88, 0, Math.PI * 2), 6, 4), p.accent, 1.4, 0.7));
    for (let i = 0; i < 9; i += 1) {
      const a = p.rand() * Math.PI * 2, r = Math.sqrt(p.rand()) * BASE * 0.8;
      shapes.push(spot(p, blobPath(f, Math.cos(a) * r, Math.sin(a) * r, 4 + p.rand() * 4, 3 + p.rand() * 3, 0.4, p.rand, 6), p.accent, 0.7));
    }
    return shapes;
  },
  bread(f, p) {
    const crust = `M${place(f, [-BASE * 0.7, BASE * 0.75]).join(" ")}L${place(f, [-BASE * 0.75, -BASE * 0.2]).join(" ")}C${place(f, [-BASE * 1.05, -BASE * 0.95]).join(" ")} ${place(f, [BASE * 1.05, -BASE * 0.95]).join(" ")} ${place(f, [BASE * 0.75, -BASE * 0.2]).join(" ")}L${place(f, [BASE * 0.7, BASE * 0.75]).join(" ")}Z`;
    const inner = blobPath(f, 0, -BASE * 0.05, BASE * 0.58, BASE * 0.62, 0.1, p.rand, 10);
    const shapes = [solid(p, crust, p.accent, 2.4), solid(p, inner, p.main, 0.8)];
    for (let i = 0; i < 6; i += 1) shapes.push(spot(p, blobPath(f, (p.rand() - 0.5) * BASE * 0.8, (p.rand() - 0.5) * BASE * 0.9, 2.2, 1.6, 0.3, p.rand, 6), p.accent, 0.5));
    return shapes;
  },
  dumplings(f, p) {
    const shapes: PlateShape[] = [];
    const all: Pt[] = [[-BASE * 0.5, -BASE * 0.35], [BASE * 0.5, -BASE * 0.3], [0, BASE * 0.42], [BASE * 0.05, -BASE * 0.02]];
    const spots = all.slice(0, 3 + Math.round(p.rand()));
    for (const [x, y] of spots) {
      shapes.push(solid(p, blobPath(f, x, y, BASE * 0.42, BASE * 0.32, 0.12, p.rand, 9), p.main, 2));
      shapes.push(thread(p, stitches(f, arc(BASE * 0.28, BASE * 0.2, 3.5, 5.9, x, y + BASE * 0.12), 3, 2.5), "#8a6a45", 1.6));
    }
    return shapes;
  },
  greens(f, p) {
    const shapes: PlateShape[] = [];
    const leaves = 3 + Math.round(p.rand() * 2);
    for (let i = 0; i < leaves; i += 1) {
      const a = (i / leaves) * Math.PI * 2 + p.rand() * 0.5;
      const leaf: Frame = { cx: place(f, [Math.cos(a) * BASE * 0.35, Math.sin(a) * BASE * 0.35])[0], cy: place(f, [Math.cos(a) * BASE * 0.35, Math.sin(a) * BASE * 0.35])[1], s: f.s, rot: f.rot + (a * 180) / Math.PI };
      const d = `M${place(leaf, [-BASE * 0.5, 0]).join(" ")}Q${place(leaf, [0, -BASE * 0.38]).join(" ")} ${place(leaf, [BASE * 0.55, 0]).join(" ")}Q${place(leaf, [0, BASE * 0.38]).join(" ")} ${place(leaf, [-BASE * 0.5, 0]).join(" ")}Z`;
      shapes.push(solid(p, d, i % 2 ? p.accent : p.main, 1.8));
      shapes.push(thread(p, stitches(leaf, [[-BASE * 0.42, 0], [BASE * 0.45, 0]], 4, 2.5), "#3f6b30", 1.3));
    }
    return shapes;
  },
  diced(f, p) {
    const shapes: PlateShape[] = [];
    for (let i = 0; i < 12; i += 1) {
      const a = p.rand() * Math.PI * 2, r = Math.sqrt(p.rand()) * BASE * 0.95;
      const x = Math.cos(a) * r, y = Math.sin(a) * r, k = 4 + p.rand() * 3;
      const d = i % 3 === 0 ? blobPath(f, x, y, k, k, 0.1, p.rand, 7) : `M${place(f, [x - k, y - k]).join(" ")}L${place(f, [x + k, y - k * 0.8]).join(" ")}L${place(f, [x + k * 0.9, y + k]).join(" ")}L${place(f, [x - k * 0.9, y + k * 0.9]).join(" ")}Z`;
      shapes.push(solid(p, d, i % 2 ? p.accent : p.main, 1.3));
    }
    return shapes;
  },
  slices(f, p) {
    const shapes: PlateShape[] = [];
    const count = 3 + Math.round(p.rand());
    for (let i = 0; i < count; i += 1) {
      const x = (i - (count - 1) / 2) * BASE * 0.55, y = (i % 2 ? 1 : -1) * BASE * 0.12;
      shapes.push(solid(p, blobPath(f, x, y, BASE * 0.38, BASE * 0.38, 0.05, p.rand, 10), p.main, 2));
      shapes.push(thread(p, stitches(f, arc(BASE * 0.26, BASE * 0.26, 0, Math.PI * 2, x, y), 3, 2.5), p.accent, 1.4));
      for (let k = 0; k < 3; k += 1) {
        const a = (k / 3) * Math.PI * 2 + 0.5;
        shapes.push(spot(p, blobPath(f, x + Math.cos(a) * BASE * 0.13, y + Math.sin(a) * BASE * 0.13, 2.2, 3.2, 0.1, p.rand, 6), p.accent, 0.9));
      }
    }
    return shapes;
  },
  sticks(f, p) {
    const shapes: PlateShape[] = [];
    for (let i = 0; i < 6; i += 1) {
      const x = (i - 2.5) * BASE * 0.26, y = (p.rand() - 0.5) * BASE * 0.3, t = (p.rand() - 0.5) * 0.5, h = BASE * (0.7 + p.rand() * 0.3), w = BASE * 0.1;
      const corner = (dx: number, dy: number) => place(f, [x + dx * Math.cos(t) - dy * Math.sin(t), y + dx * Math.sin(t) + dy * Math.cos(t)]).join(" ");
      shapes.push(solid(p, `M${corner(-w, -h)}L${corner(w, -h)}L${corner(w, h)}L${corner(-w, h)}Z`, i % 2 ? p.main : p.accent, 1.6));
    }
    return shapes;
  },
  cake(f, p) {
    const tri = `M${place(f, [-BASE * 0.9, BASE * 0.6]).join(" ")}L${place(f, [BASE * 0.9, BASE * 0.6]).join(" ")}L${place(f, [0, -BASE * 0.85]).join(" ")}Z`;
    const shapes = [solid(p, tri, p.main, 2.4)];
    // The slice spans y from -0.85 (tip) to 0.6 (base); its half-width grows linearly towards the base.
    for (const y of [0.1, 0.38]) {
      const half = BASE * 0.9 * ((y + 0.85) / 1.45) - BASE * 0.12;
      shapes.push(thread(p, stitches(f, [[-half, BASE * y], [half, BASE * y]], 5, 3), p.accent, 2.4));
    }
    shapes.push(solid(p, blobPath(f, 0, -BASE * 0.55, BASE * 0.14, BASE * 0.14, 0.1, p.rand, 7), p.accent, 1.4));
    return shapes;
  },
  fruit(f, p) {
    return [
      solid(p, blobPath(f, 0, 0, BASE * 0.72, BASE * 0.7, 0.1, p.rand, 11), p.main, 2.4),
      thread(p, stitches(f, arc(BASE * 0.45, BASE * 0.42, 3.6, 4.6), 4, 2.5), "#fbf3e3", 2, 0.9),
      solid(p, `M${place(f, [0, -BASE * 0.66]).join(" ")}Q${place(f, [BASE * 0.3, -BASE * 1.0]).join(" ")} ${place(f, [BASE * 0.48, -BASE * 0.78]).join(" ")}Q${place(f, [BASE * 0.2, -BASE * 0.62]).join(" ")} ${place(f, [0, -BASE * 0.66]).join(" ")}Z`, p.accent, 1.6),
    ];
  },
  mound(f, p) {
    const shapes = [solid(p, blobPath(f, 0, 0, BASE, BASE * 0.8, 0.25, p.rand, 11), p.main, 2.2)];
    for (let i = 0; i < 3; i += 1) shapes.push(thread(p, stitches(f, arc(BASE * (0.25 + i * 0.2), BASE * (0.2 + i * 0.16), 3.4 + i * 0.2, 5.6 + i * 0.3), 5, 3), i === 1 ? "#fbf3e3" : p.accent, 1.8, 0.9));
    return shapes;
  },
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

// Draws the chosen elements back to front. Unknown forms or colours are skipped; positions are
// pulled inside the food area so nothing spills over the plate's rim.
export function drawElements(elements: FoodElement[]): PlateShape[] {
  const shapes: PlateShape[] = [];
  elements.slice(0, 10).forEach((element, index) => {
    const draw = forms[element.form];
    const main = foodColours[element.main];
    const accent = foodColours[element.accent];
    if (!draw || !main || !accent) return;
    const s = clamp(element.size, 0.6, 1.6);
    const reach = FOOD_RADIUS - BASE * s * 0.9;
    let dx = clamp(element.x, 0, 400) - CENTRE, dy = clamp(element.y, 0, 400) - CENTRE;
    const distance = Math.hypot(dx, dy);
    if (distance > reach) { dx = (dx / distance) * Math.max(0, reach); dy = (dy / distance) * Math.max(0, reach); }
    const frame: Frame = { cx: CENTRE + dx, cy: CENTRE + dy, s, rot: clamp(element.rotation, -360, 360) };
    shapes.push(...draw(frame, { main, accent, id: element.component_id, rand: rng(index * 7919 + element.form.length * 104729 + Math.round(element.x * 31 + element.y)) }));
  });
  return shapes;
}
