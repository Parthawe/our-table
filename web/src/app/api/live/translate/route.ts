import { readCaption, translateCaption } from "../../../../server/translate.ts";
import { handle, once } from "../../../../server/respond.ts";

// Live captions: one finished phrase, translated into the listener's language. The same language on
// both sides is returned as spoken without a call. Captions count in their own visitor-limit bucket.
export async function POST(request: Request) {
  return handle(request, async (body) => {
    const input = readCaption(body);
    if (input.from === input.to) return { text: input.text };
    return once(body.requestId, () => translateCaption(input), { scope: "translate", input });
  }, { bucket: "captions" });
}
