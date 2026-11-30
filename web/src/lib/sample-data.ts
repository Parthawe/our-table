import own from "../fixtures/public/fish-maggi.json" with { type: "json" };
import earlier from "../fixtures/public/fictional-soup-bread.json" with { type: "json" };

export type Slot = "A" | "B";
export type Rendering = {
  schema_version: string;
  record_kind: string;
  id: string;
  revision: number;
  publication_state: string;
  sample: { kind: string; label: string };
  food_image: { id: string; provenance: string; media_type: string };
  origins: { slot: string; summary: string; wording: string; listener?: { slot: string; text: string; wording: string } }[];
  combination_explanation: string;
  combination_wording: string;
  story_traces: { id: string; kind: string; component_id: string; source_slot: string; listener_slot: string; wording: string; text: string; authored_motif_key?: string }[];
  food_details: { id: string; label: string; source_slot: string }[];
};

// Explicit public snapshots only. Never import fixtures/private/ into this graph.
// A parity test detects drift from the contracts owner's public rendering files.
export function checkSample(rendering: Rendering): Rendering {
  if (rendering.schema_version !== "1.0.0" || rendering.record_kind !== "contribution_rendering" ||
      rendering.publication_state !== "sample_only" || !rendering.sample?.label ||
      rendering.origins.length !== 2 || !["A", "B"].every((slot) => rendering.origins.some((origin) => origin.slot === slot))) {
    throw new Error("Unsupported sample rendering. Use a reviewed v1 sample fixture.");
  }
  return rendering;
}

export const ownPlate = checkSample(own);
export const earlierPlate = checkSample(earlier);

// Set only by the GitHub Pages build (next.config.ts), where the site lives under /our-table.
// next/image doesn't add basePath to src, so the sample SVGs carry it here.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Title searches for the sample plate's foods. "Maggi" is searched as noodles, the food it names.
export const sampleSearches = [
  { term: "fish", component_id: "fish" }, { term: "noodles", component_id: "noodles" },
  { term: "tomato", component_id: "sauce" }, { term: "coconut", component_id: "sauce" },
];

export const ownFood = Object.freeze({
  fixtureAssetId: ownPlate.food_image.id,
  src: `${basePath}/samples/fish-maggi.svg`,
  alt: "Authored sample illustration of crisp fish, vegetable Maggi, and coconut–tomato sauce. Portions are illustrative.",
});
export const earlierFood = Object.freeze({
  fixtureAssetId: earlierPlate.food_image.id,
  src: `${basePath}/samples/soup-bread.svg`,
  alt: "Authored illustration of soup beside bread for the fictional earlier-pair example.",
});

export function originFor(rendering: Rendering, slot: string) {
  const origin = rendering.origins.find((story) => story.slot === slot);
  if (!origin) throw new Error("This sample is missing a source story.");
  return origin;
}

export const turns = {
  meal_a: { slot: "A", kind: "meal", text: originFor(ownPlate, "A").summary },
  meal_b: { slot: "B", kind: "meal", text: originFor(ownPlate, "B").summary },
  listening_a: { slot: "A", kind: "listening", text: originFor(ownPlate, "B").listener!.text },
  listening_b: { slot: "B", kind: "listening", text: originFor(ownPlate, "A").listener!.text },
} as const;

export type Turn = keyof typeof turns;
export const seat = (slot: string) => slot === "A" ? "Left seat" : "Right seat";
