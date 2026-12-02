import { listenFor } from "../../../../server/live";
import { LiveError } from "../../../../server/errors";
import { handle, once } from "../../../../server/respond";

// Storyboard v3: as a spoken question ends, the symbols from each person's answer (and, after the
// meal question, the cue line). Either answer may be empty; at least one must have words.
export async function POST(request: Request) {
  return handle(request, async (body) => {
    const note = body.note === "q2" || body.note === "q3" ? body.note : null;
    if (!note) throw new LiveError("Unknown question.", 400);
    const text = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 2500) : "";
    const textA = text(body.textA), textB = text(body.textB);
    if (textA.length < 3 && textB.length < 3) throw new LiveError("Nothing was heard to draw from.", 400);
    return once(body.requestId, () => listenFor(note, textA, textB), { scope: "listen", input: { note, textA, textB } });
  });
}
