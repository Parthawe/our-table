import { MODEL, claudeConfigured } from "../../../../server/claude.ts";
import { budgetStatus } from "../../../../server/ledger.ts";
import { momaConfigured } from "../../../../server/moma.ts";
import { speechStatus } from "../../../../server/deepgram.ts";
import type { LiveStatus } from "../../../../lib/live-types.ts";
import { hostedLive, publicDemo } from "../../../../server/public-mode.ts";
import { requireLocalRequest } from "../../../../server/request-policy.ts";
import { LiveError } from "../../../../server/errors.ts";
import { databaseConfigured } from "../../../../server/db.ts";
import { carriedSpend } from "../../../../server/spend-online.ts";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (publicDemo()) return Response.json({ claude: false, moma: momaConfigured(), model: MODEL, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0 }, speech: { configured: false, browser: false, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0, rate_per_minute: 0 } }, hosted: false, saves: false }, { headers: { "cache-control": "no-store" } });
    requireLocalRequest(request);
    // If the database's spending total can't be read, live calls are blocked, so none is shown as left.
    const carried = await carriedSpend().catch(() => null);
    const budget = carried === null ? { ...budgetStatus(), remaining: 0 } : budgetStatus(carried);
    const status: LiveStatus = { claude: claudeConfigured(), moma: momaConfigured(), model: MODEL, budget, speech: speechStatus(), hosted: hostedLive(), saves: !hostedLive() || databaseConfigured() };
    return Response.json(status, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof LiveError ? error.message : "Status unavailable." }, { status: error instanceof LiveError ? error.status : 500, headers: { "cache-control": "no-store" } });
  }
}
