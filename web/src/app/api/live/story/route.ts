import { LiveError } from "../../../../server/claude";
import { readTurn, writeStoryLayer } from "../../../../server/live";
import { handle, once } from "../../../../server/respond";
import type { Slot } from "../../../../lib/live-types";

export async function POST(request: Request) {
  return handle(request, async (body) => {
    const input = {
      mealA: readTurn(body.mealA, "The left seat's meal memory"),
      mealB: readTurn(body.mealB, "The right seat's meal memory"),
      listeningA: readTurn(body.listeningA, "The left seat's listening response"),
      listeningB: readTurn(body.listeningB, "The right seat's listening response"),
      components: readComponents(body.components),
    };
    return once(body.requestId, () => writeStoryLayer(input), { scope: "story", input });
  });
}

function readComponents(value: unknown) {
  if (!Array.isArray(value) || value.length > 5) throw new LiveError("Plate components are missing.", 400);
  return value.map((item) => {
    const { id, label, source_slot } = (item ?? {}) as Record<string, unknown>;
    if (typeof id !== "string" || !/^[a-z0-9-]{1,40}$/.test(id) || typeof label !== "string" || (source_slot !== "A" && source_slot !== "B")) {
      throw new LiveError("A plate component is malformed.", 400);
    }
    return { id, label: label.slice(0, 40), source_slot: source_slot as Slot };
  });
}
