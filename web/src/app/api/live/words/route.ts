import { writeTableWords } from "../../../../server/live";
import { LiveError } from "../../../../server/errors";
import { handle, once } from "../../../../server/respond";
import type { Slot } from "../../../../lib/live-types";

// Storyboard v3: once the dish is painted, the plate messages, the bubbles' three lines and the
// ingredients line.
export async function POST(request: Request) {
  return handle(request, async (body) => {
    const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 2500) : "";
    const components = Array.isArray(body.components) ? body.components.slice(0, 6).map((item) => {
      const { id, label, source_slot } = (item ?? {}) as Record<string, unknown>;
      if (typeof id !== "string" || typeof label !== "string" || (source_slot !== "A" && source_slot !== "B")) throw new LiveError("A plate component is malformed.", 400);
      return { id: id.slice(0, 40), label: label.slice(0, 40), source_slot: source_slot as Slot };
    }) : [];
    if (!components.length) throw new LiveError("The plate's foods are missing.", 400);
    const input = {
      mealA: text(body.mealA), mealB: text(body.mealB), newsA: text(body.newsA), newsB: text(body.newsB),
      listeningA: text(body.listeningA), listeningB: text(body.listeningB), components,
    };
    return once(body.requestId, () => writeTableWords(input), { scope: "words", input });
  });
}
