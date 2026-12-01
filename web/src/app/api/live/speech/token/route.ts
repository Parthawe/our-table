import { issueSpeechTicket } from "../../../../../server/deepgram.ts";
import { handle } from "../../../../../server/respond.ts";

// Issues one short-lived Deepgram token for one turn, after reserving that turn's worst-case cost.
export async function POST(request: Request) {
  return handle(request, (body) => issueSpeechTicket(body.turn, fetch, request.signal));
}
