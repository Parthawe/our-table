import { composePlate, readTurn } from "../../../../server/live";
import { handle, once } from "../../../../server/respond";

export async function POST(request: Request) {
  return handle(request, async (body) => {
    const mealA = readTurn(body.mealA, "The left seat's meal memory");
    const mealB = readTurn(body.mealB, "The right seat's meal memory");
    return once(body.requestId, () => composePlate(mealA, mealB), { scope: "compose", input: { mealA, mealB } });
  });
}
