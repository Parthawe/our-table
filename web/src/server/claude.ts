import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { BudgetError, PRICED_MODEL, reserve, settle, worstCase } from "./ledger";

// Parth selected Claude Sonnet 5.5 for composition and listening interpretation.
export const MODEL = PRICED_MODEL;

export class LiveError extends Error {
  constructor(message: string, readonly status = 502) { super(message); }
}

let client: Anthropic | null = null;
export function claudeConfigured() { return !!process.env.ANTHROPIC_API_KEY; }
function getClient() {
  if (!claudeConfigured()) throw new LiveError("Add ANTHROPIC_API_KEY to web/.env.local to use live mode.", 503);
  client ??= new Anthropic({ maxRetries: 1, timeout: 180_000 });
  return client;
}

type Effort = "low" | "medium" | "high";

export async function structuredCall<Schema extends z.ZodType>(options: {
  route: string;
  system: string;
  user: string;
  schema: Schema;
  maxTokens: number;
  effort: Effort;
}): Promise<z.infer<Schema>> {
  const anthropic = getClient();
  let reservation: string;
  try {
    reservation = await reserve(options.route, worstCase(options.system.length + options.user.length, options.maxTokens));
  } catch (error) {
    if (error instanceof BudgetError) throw new LiveError(error.message, 402);
    throw error;
  }

  let response;
  try {
    response = await anthropic.beta.messages.parse({
      model: MODEL,
      max_tokens: options.maxTokens,
      system: options.system,
      messages: [{ role: "user", content: options.user }],
      output_config: { format: betaZodOutputFormat(options.schema), effort: options.effort },
      // Server-side fallback if a safety classifier declines on this model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
  } catch (error) {
    // Rejected requests (bad key, invalid params, rate limit) aren't billed. Anything else may have been.
    const unbilled = error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.BadRequestError ||
      error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.RateLimitError || error instanceof Anthropic.NotFoundError;
    await settle(reservation, unbilled ? "unbilled" : "unknown");
    if (error instanceof Anthropic.AuthenticationError) throw new LiveError("Claude rejected the API key in web/.env.local.", 503);
    if (error instanceof Anthropic.RateLimitError) throw new LiveError("Claude is rate-limiting this workspace. Try again shortly.", 429);
    if (error instanceof Anthropic.APIError) throw new LiveError(`Claude request failed (${error.status ?? "network"}).`);
    throw new LiveError("Claude couldn't be reached.");
  }

  await settle(reservation, { model: response.model, input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens });
  if (response.stop_reason === "refusal") throw new LiveError("Claude declined this request. Nothing was invented in its place.", 422);
  if (response.stop_reason === "max_tokens") throw new LiveError("Claude's answer was cut off before it finished.", 502);
  if (!response.parsed_output) throw new LiveError("Claude's answer didn't match the expected structure.", 502);
  return response.parsed_output;
}
