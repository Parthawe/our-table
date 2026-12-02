import { LiveError } from "./errors.ts";
import { publicDemo } from "./public-mode.ts";
import { MAX_TURN_SECONDS, SpeechBudgetError, reserveTurn, settleTurn, speechBudgetStatus } from "./speech-ledger.ts";

// Deepgram live transcription. The permanent DEEPGRAM_API_KEY never leaves this server: the
// browser gets a short-lived access token from POST /v1/auth/grant and opens the WebSocket itself.
// Docs checked November 30, 2026:
// https://developers.deepgram.com/reference/auth/tokens/grant
// https://developers.deepgram.com/guides/fundamentals/token-based-authentication

const GRANT_URL = "https://api.deepgram.com/v1/auth/grant";
// Long enough to open the socket; an open socket stays open after the token expires.
export const TOKEN_TTL_SECONDS = 30;
export const GRANT_TIMEOUT_MS = 5000;

export const turnKinds = ["meal_a", "meal_b", "listening_a", "listening_b"] as const;
export type SpeechTurn = (typeof turnKinds)[number];

// In public demo mode speech is off even if a key is present.
export function deepgramConfigured() { return !!process.env.DEEPGRAM_API_KEY && !publicDemo(); }

// The browser's own speech recognition (Chrome sends the audio to Google). On unless set to "0".
export function browserSpeechAllowed() { return process.env.OUR_TABLE_BROWSER_SPEECH !== "0" && !publicDemo(); }

export function speechStatus() {
  return { configured: deepgramConfigured(), browser: browserSpeechAllowed(), budget: speechBudgetStatus() };
}

export type SpeechTicket = { access_token: string; expires_in: number; reservation: string; max_seconds: number };

// Reserves one turn's worst case, then asks Deepgram for a temporary token. A failed grant
// settles the reservation at its elapsed time (effectively zero), never at a guessed amount.
export async function issueSpeechTicket(turn: unknown, fetcher: typeof fetch = fetch, signal?: AbortSignal, timeoutMs = GRANT_TIMEOUT_MS): Promise<SpeechTicket> {
  if (!deepgramConfigured()) throw new LiveError("Speech isn't connected. Add DEEPGRAM_API_KEY to web/.env.local, save, then restart the app.", 503);
  if (typeof turn !== "string" || !(turnKinds as readonly string[]).includes(turn)) throw new LiveError("Unknown turn.", 400);
  let reservation: string;
  try {
    reservation = await reserveTurn(turn);
  } catch (error) {
    if (error instanceof SpeechBudgetError) throw new LiveError(error.message, 402);
    throw error;
  }
  let response: Response;
  try {
    response = await fetcher(GRANT_URL, {
      method: "POST",
      headers: { authorization: `Token ${process.env.DEEPGRAM_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ ttl_seconds: TOKEN_TTL_SECONDS }),
      cache: "no-store",
      signal: AbortSignal.any([AbortSignal.timeout(timeoutMs), ...(signal ? [signal] : [])]),
    });
  } catch {
    await settleTurn(reservation, 0);
    throw new LiveError("Deepgram couldn't be reached.", 502);
  }
  const json = await response.json().catch(() => null) as { access_token?: unknown; expires_in?: unknown } | null;
  if (!response.ok || typeof json?.access_token !== "string") {
    await settleTurn(reservation, 0);
    // 401/403 usually means the key is wrong or lacks Member permission, which the grant endpoint requires.
    const hint = response.status === 401 || response.status === 403 ? " Check that the key is valid and has Member (or higher) permission." : "";
    throw new LiveError(`Deepgram refused a speech token (HTTP ${response.status}).${hint}`, 502);
  }
  return {
    access_token: json.access_token,
    expires_in: typeof json.expires_in === "number" ? json.expires_in : TOKEN_TTL_SECONDS,
    reservation, max_seconds: MAX_TURN_SECONDS,
  };
}

export async function settleSpeech(reservation: unknown, seconds: unknown) {
  if (typeof reservation !== "string" || !/^[a-z0-9-]{4,40}$/.test(reservation)) throw new LiveError("Missing reservation.", 400);
  await settleTurn(reservation, typeof seconds === "number" ? seconds : Number.NaN);
  return speechBudgetStatus();
}
