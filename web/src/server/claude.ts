import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { BudgetError, PRICED_MODEL, reserve, settle, worstCase } from "./ledger.ts";
import { LiveError } from "./errors.ts";
import { hostedLive, publicDemo } from "./public-mode.ts";

export { LiveError };

// Parth asked for a lower-cost model for the pilot: Claude Haiku 5.5 (Sonnet 5.5 was the original pick).
// Haiku has no server-side refusal fallback, so a refusal surfaces as an honest error.
export const MODEL = PRICED_MODEL;

// Online, visitors read these, so each failure has a plain line for them; the table computer keeps the
// operator's wording, which names what to fix.
const said = (operator: string, visitor: string) => hostedLive() ? visitor : operator;

let client: Anthropic | null = null;
// In public demo mode Claude is off even if a key is present, so visitors can't spend the pilot budget.
export function claudeConfigured() { return !!process.env.ANTHROPIC_API_KEY && !publicDemo(); }
function getClient() {
  if (!claudeConfigured()) throw new LiveError(said("Add ANTHROPIC_API_KEY to web/.env.local to use live mode.", "The table can't paint right now. Watch the sample from the home page instead."), 503);
  // Retrying an ambiguous response can bill another generation. Any retry must
  // be deliberate and receive its own reservation; SDK retries stay disabled.
  client ??= new Anthropic({ maxRetries: 0, timeout: 180_000 });
  return client;
}

type Effort = "low" | "medium" | "high";
// An image sent before the text, with the input tokens to reserve for it (base64 bytes are not tokens).
export type ImageInput = { mediaType: "image/webp" | "image/png" | "image/jpeg"; data: string; tokens: number };

export async function structuredCall<Schema extends z.ZodType>(options: {
  route: string;
  system: string;
  user: string;
  images?: ImageInput[];
  schema: Schema;
  maxTokens: number;
  effort: Effort;
}): Promise<z.infer<Schema>> {
  const anthropic = getClient();
  const format = betaZodOutputFormat(options.schema);
  const images = options.images ?? [];
  const inputBytes = Buffer.byteLength(JSON.stringify({ system: options.system, user: options.user, format }), "utf8") +
    images.reduce((sum, image) => sum + Math.ceil(image.tokens), 0);
  let reservation: string;
  try {
    reservation = await reserve(options.route, worstCase(inputBytes, options.maxTokens));
  } catch (error) {
    if (error instanceof BudgetError) throw new LiveError(said(error.message, "The table has painted all the plates it can for now. Watch the sample from the home page instead."), 402);
    throw error;
  }

  let response;
  try {
    response = await anthropic.beta.messages.parse({
      model: MODEL,
      max_tokens: options.maxTokens,
      system: options.system,
      messages: [{ role: "user", content: images.length ? [
        ...images.map((image) => ({ type: "image" as const, source: { type: "base64" as const, media_type: image.mediaType, data: image.data } })),
        { type: "text" as const, text: options.user },
      ] : options.user }],
      output_config: { format, effort: options.effort },
    });
  } catch (error) {
    // Rejected requests (bad key, invalid params, rate limit) aren't billed. Anything else may have been.
    const unbilled = error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.BadRequestError ||
      error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.RateLimitError || error instanceof Anthropic.NotFoundError;
    await settle(reservation, unbilled ? "unbilled" : "unknown");
    if (error instanceof Anthropic.AuthenticationError) throw new LiveError(said("Claude rejected this table's API key.", "The table can't paint right now. Watch the sample from the home page instead."), 503);
    if (error instanceof Anthropic.RateLimitError) throw new LiveError(said("Claude is rate-limiting this workspace. Try again shortly.", "The table is very busy right now. Try again in a minute."), 429);
    if (error instanceof Anthropic.APIError) throw new LiveError(said(`Claude request failed (${error.status ?? "network"}).`, "The table couldn't paint just now. Try again."));
    throw new LiveError(said("Claude couldn't be reached.", "The table couldn't reach Claude just now. Try again."));
  }

  // No fallbacks are requested, but if usage.iterations is ever present it lists every billed attempt.
  const iterations = response.usage.iterations?.map((item) => ({
    model: "model" in item ? item.model : null, input_tokens: item.input_tokens, output_tokens: item.output_tokens,
  }));
  await settle(reservation, { model: response.model, input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens, iterations });
  if (response.stop_reason === "refusal") throw new LiveError("Claude declined this request. Nothing was invented in its place.", 422);
  if (response.stop_reason === "max_tokens") throw new LiveError(said("Claude's answer was cut off before it finished.", "The table's answer came back unfinished. Try again."), 502);
  if (!response.parsed_output) throw new LiveError(said("Claude's answer didn't match the expected structure.", "The table's answer came back unfinished. Try again."), 502);
  return response.parsed_output;
}
