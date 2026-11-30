// Rewrites the dated MoMA snapshot that the GitHub Pages copy of /table shows.
// The committed snapshot (2026-11-30) came from the server route with Claude's picks.
// This script is the free alternative: the same title search and title matching
// as the route without Claude, writing only public catalogue metadata.
//
//   node --env-file=.env.local --experimental-strip-types scripts/moma-snapshot.ts
//
// MOMA_API_TOKEN comes from the environment and is never written or printed.
import { writeFileSync } from "node:fs";
import { cleanSearches, titlePicks } from "../src/server/checks.ts";
import { searchCollection } from "../src/server/moma.ts";
import { ownPlate, sampleSearches } from "../src/lib/sample-data.ts";
import type { MomaSnapshot } from "../src/lib/live-types.ts";

if (!process.env.MOMA_API_TOKEN) {
  console.error("MOMA_API_TOKEN is not set. Run with --env-file=.env.local.");
  process.exit(1);
}

const components = ownPlate.food_details.map(({ id, label }) => ({ id, label }));
const searches = cleanSearches(sampleSearches, components);
const results = await Promise.all(searches.map(async (search) => ({ search, works: await searchCollection(search.term) })));
const works = titlePicks(results, components);
if (!works.length) {
  console.error("No title matches came back. The snapshot was not changed.");
  process.exit(1);
}

const snapshot: MomaSnapshot = {
  captured_on: new Date().toISOString().slice(0, 10),
  source: "MoMA Collection API (api.moma.org), title search",
  matcher: "title",
  searched: searches.map((search) => search.term),
  // On-view status changes; the static page doesn't repeat it from an old capture.
  works: works.map((work) => ({ ...work, onView: false })),
};
const target = new URL("../src/fixtures/public/moma-snapshot.json", import.meta.url);
writeFileSync(target, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`Wrote ${works.length} works for ${snapshot.searched.join(", ")} (${snapshot.captured_on}).`);
