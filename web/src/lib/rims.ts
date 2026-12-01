// Rims from real plates in public-domain museum collections (Alfonssette's repository sheet). Credits are
// in web/public/rims/README.md. Each image is the whole plate, squared so its edge meets the image edge.
// The table shows only that plate's own decorated border: `inner` is where the border begins, as a
// fraction of the plate's radius, so no motif from the middle of the plate is cut in half.
export const RIMS = [
  { file: "nga-19419.jpg", title: "Plate, Index of American Design, National Gallery of Art", inner: 0.8 },
  { file: "met-5962.jpg", title: "Redware plate, 1815–25, The Met", inner: 0.88 },
  { file: "met-48815.jpg", title: "Plate with scalloped rim, The Met", inner: 0.86 },
  { file: "met-5978.jpg", title: "Redware plate, 1816, The Met", inner: 0.88 },
] as const;

// Set only by the GitHub Pages build, where the site lives under /our-table.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const rimAt = (index: number) => RIMS[((index % RIMS.length) + RIMS.length) % RIMS.length];
export const rimSrc = (index: number) => `${basePath}/rims/${rimAt(index).file}`;

// Two different rims for a new encounter.
export function pickRims(random = Math.random): [number, number] {
  const a = Math.floor(random() * RIMS.length);
  return [a, (a + 1 + Math.floor(random() * (RIMS.length - 1))) % RIMS.length];
}
