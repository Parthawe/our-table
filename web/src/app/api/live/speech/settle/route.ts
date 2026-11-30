import { settleSpeech } from "../../../../../server/deepgram.ts";
import { handle } from "../../../../../server/respond.ts";

// Settles a turn's reservation when its stream closes. Seconds only; no audio or text.
export async function POST(request: Request) {
  return handle(request, (body) => settleSpeech(body.reservation, body.seconds));
}
