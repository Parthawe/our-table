import { MODEL, claudeConfigured } from "../../../../server/claude";
import { budgetStatus } from "../../../../server/ledger";
import { momaConfigured } from "../../../../server/moma";
import { speechStatus } from "../../../../server/deepgram";
import type { LiveStatus } from "../../../../lib/live-types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const status: LiveStatus = { claude: claudeConfigured(), moma: momaConfigured(), model: MODEL, budget: budgetStatus(), speech: speechStatus() };
    return Response.json(status, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Status unavailable." }, { status: 500 });
  }
}
