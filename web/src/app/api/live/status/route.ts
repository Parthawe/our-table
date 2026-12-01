import { MODEL, claudeConfigured } from "../../../../server/claude";
import { budgetStatus } from "../../../../server/ledger";
import { momaConfigured } from "../../../../server/moma";
import { speechStatus } from "../../../../server/deepgram";
import type { LiveStatus } from "../../../../lib/live-types";
import { publicDemo } from "../../../../server/public-mode";
import { requireLocalRequest } from "../../../../server/request-policy";
import { LiveError } from "../../../../server/errors";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (publicDemo()) return Response.json({ claude: false, moma: momaConfigured(), model: MODEL, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0 }, speech: { configured: false, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0, rate_per_minute: 0 } } }, { headers: { "cache-control": "no-store" } });
    requireLocalRequest(request);
    const status: LiveStatus = { claude: claudeConfigured(), moma: momaConfigured(), model: MODEL, budget: budgetStatus(), speech: speechStatus() };
    return Response.json(status, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Status unavailable." }, { status: error instanceof LiveError ? error.status : 500, headers: { "cache-control": "no-store" } });
  }
}
