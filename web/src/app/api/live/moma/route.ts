import { LiveError } from "../../../../server/claude.ts";
import { findCollectionWorks } from "../../../../server/live.ts";
import { momaConfigured } from "../../../../server/moma.ts";
import { handle, once } from "../../../../server/respond.ts";
import { hostedLive, publicDemo } from "../../../../server/public-mode.ts";

// Works without Claude: plain title matches. With a Claude key, Claude chooses and explains instead.
// Always answers with a work: by food, by the stories' mood, by broad words, or a stored one.
// On the public demo it needs the hosted passcode (handle() checks it for publicRead), and is off without one.
export async function POST(request: Request) {
  return handle(request, async (body) => {
    if (!momaConfigured()) throw new LiveError(`Add MOMA_API_TOKEN to ${hostedLive() ? "this host's settings" : "web/.env.local"} to search MoMA's collection.`, 503);
    const components = Array.isArray(body.components) ? body.components.flatMap((item) => {
      const { id, label } = (item ?? {}) as Record<string, unknown>;
      return typeof id === "string" && typeof label === "string" ? [{ id: id.slice(0, 40), label: label.slice(0, 40) }] : [];
    }).slice(0, 5) : [];
    const searches = Array.isArray(body.searches) ? body.searches.flatMap((item) => {
      const { term, component_id } = (item ?? {}) as Record<string, unknown>;
      return typeof term === "string" ? [{ term, component_id: typeof component_id === "string" ? component_id : "" }] : [];
    }) : [];
    if (!components.length) throw new LiveError("The plate has no foods to search for yet.", 400);
    // The feeling the two stories share, searched when no food finds a work. Cleaned again in findCollectionWorks.
    const moods = Array.isArray(body.moods) ? body.moods.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 40)).slice(0, 5) : [];
    const combination = typeof body.combination === "string" ? body.combination.slice(0, 300) : "";
    // Each person's story in a sentence (Composition.origins), so Claude can link a work to a person, not a food.
    const origins = Array.isArray(body.origins) ? body.origins.flatMap((item) => {
      const { slot, summary } = (item ?? {}) as Record<string, unknown>;
      return (slot === "A" || slot === "B") && typeof summary === "string" ? [{ slot: slot as "A" | "B", summary: summary.slice(0, 400) }] : [];
    }).slice(0, 2) : [];
    // What else each said (the good news, what stayed with them), so the search can follow the stories, not only the food.
    const said = Array.isArray(body.said) ? body.said.flatMap((item) => {
      const { slot, text } = (item ?? {}) as Record<string, unknown>;
      return (slot === "A" || slot === "B") && typeof text === "string" && text.trim() ? [{ slot: slot as "A" | "B", text: text.slice(0, 400) }] : [];
    }).slice(0, 6) : [];
    const input = { searches, components, combination, moods, origins, said };
    return once(body.requestId, () => findCollectionWorks(input), { scope: "moma", input });
  }, { publicRead: publicDemo() });
}
