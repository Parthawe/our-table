import { composePlate, readTurn } from "../../../../server/live";
import { handle, once } from "../../../../server/respond";
import { hostedLive } from "../../../../server/public-mode";
import { issueSaveTicket } from "../../../../server/save-ticket";

export async function POST(request: Request) {
  return handle(request, async (body) => {
    const mealA = readTurn(body.mealA, "The left seat's meal memory");
    const mealB = readTurn(body.mealB, "The right seat's meal memory");
    const plate = await once(body.requestId, () => composePlate(mealA, mealB), { scope: "compose", input: { mealA, mealB } });
    // Online, the dish comes with the ticket that lets this pair save it (save-ticket.ts).
    return hostedLive() ? { ...plate, save_ticket: issueSaveTicket(plate) } : plate;
  });
}
