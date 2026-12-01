import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { serialized } from "./file-lock.ts";

// Cumulative Deepgram spend for the pilot, kept apart from the Claude ledger. It never resets,
// reserves a whole turn's worst case before a stream opens, and settles when the stream closes.
// Stores times, seconds and dollars only, never audio or text.

const HARD_CAP_USD = 2; // Parth's Deepgram allocation within the $5 pilot.
// Planning allowance per streamed minute until the opted-out (mip_opt_out=true) tariff is confirmed.
// Deepgram's public Nova-3 Multilingual list price is lower; this is deliberately conservative.
export const RATE_PER_MINUTE = 0.02;
// One stream covers one turn. The client stops sending audio at this length.
export const MAX_TURN_SECONDS = 240;

// OUR_TABLE_SPEECH_LEDGER_FILE exists so tests can use a temporary ledger. Leave it unset in real use.
const ledgerFile = () => process.env.OUR_TABLE_SPEECH_LEDGER_FILE || path.join(process.cwd(), ".data", "deepgram-ledger.json");

type Entry = { id: string; turn: string; at: string; reserved: number; actual: number | null; seconds?: number };
type Ledger = { version: 1; entries: Entry[] };

export class SpeechBudgetError extends Error {}

// Unset or blank means the full $2. 0 stops speech spending, as OUR_TABLE_CLAUDE_BUDGET_USD=0 stops
// Claude. A value that isn't a non-negative number blocks recording rather than falling back to the cap.
export function speechBudgetLimit() {
  const configured = process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD?.trim();
  if (!configured) return HARD_CAP_USD;
  const requested = Number(configured);
  if (!Number.isFinite(requested) || requested < 0) throw new SpeechBudgetError("The configured speech allowance is invalid. Recording is blocked.");
  return Math.min(requested, HARD_CAP_USD);
}

export const costOf = (seconds: number) => Math.ceil(Math.max(0, seconds)) / 60 * RATE_PER_MINUTE;
export const turnReservation = () => costOf(MAX_TURN_SECONDS);

const isMoney = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

// The same checks as the Claude ledger: a hand-edited or damaged entry blocks recording instead of
// adding a string or a negative amount to the total.
function validLedger(value: unknown): value is Ledger {
  if (!value || typeof value !== "object") return false;
  const ledger = value as Ledger;
  if (ledger.version !== 1 || !Array.isArray(ledger.entries)) return false;
  const ids = new Set<string>();
  return ledger.entries.every((entry) => {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || !entry.id || ids.has(entry.id) ||
        typeof entry.turn !== "string" || typeof entry.at !== "string" || !Number.isFinite(Date.parse(entry.at)) ||
        !isMoney(entry.reserved) || !(entry.actual === null || isMoney(entry.actual)) ||
        !(entry.seconds === undefined || isMoney(entry.seconds))) return false;
    ids.add(entry.id);
    return true;
  }) && isMoney(ledger.entries.reduce((sum, entry) => sum + (entry.actual ?? entry.reserved), 0));
}

function load(): Ledger {
  try {
    const parsed = JSON.parse(readFileSync(/*turbopackIgnore: true*/ ledgerFile(), "utf8")) as Ledger;
    if (validLedger(parsed)) return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { version: 1, entries: [] };
  }
  // A corrupt ledger must not silently reset spending to zero.
  throw new SpeechBudgetError("The local speech ledger could not be read. Recording is blocked until it is checked.");
}

function save(ledger: Ledger) {
  const file = ledgerFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  writeFileSync(temp, JSON.stringify(ledger, null, 2));
  renameSync(temp, file);
}

function totals(ledger: Ledger) {
  let spent = 0, reserved = 0;
  for (const entry of ledger.entries) {
    if (entry.actual === null) reserved += entry.reserved;
    else spent += entry.actual;
  }
  return { spent, reserved };
}

export function speechBudgetStatus() {
  const { spent, reserved } = totals(load());
  const limit = speechBudgetLimit();
  return { limit, spent: round(spent), reserved: round(reserved), remaining: round(Math.max(0, limit - spent - reserved)), rate_per_minute: RATE_PER_MINUTE };
}

// Serialized within this process and, through a lock file, across servers sharing .data/.
const locked = serialized(() => `${ledgerFile()}.lock`, {
  busy: () => new SpeechBudgetError("The speech ledger is locked by another update. Check it before recording again."),
});

export function reserveTurn(turn: string) {
  return locked(() => {
    const ledger = load();
    const { spent, reserved } = totals(ledger);
    const amount = turnReservation();
    if (spent + reserved + amount > speechBudgetLimit() + 1e-9) {
      throw new SpeechBudgetError("The speech allowance is used up, so recording didn't start.");
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    ledger.entries.push({ id, turn, at: new Date().toISOString(), reserved: amount, actual: null });
    save(ledger);
    return id;
  });
}

// Charges the longer of the client's streamed seconds and the server's wall-clock time since the
// reservation, capped at the reservation. A stream that never settles stays fully reserved.
// A stream that failed to open is still charged its elapsed seconds; nothing is settled as free.
export function settleTurn(id: string, clientSeconds: number, now = Date.now()) {
  return locked(() => {
    const ledger = load();
    const entry = ledger.entries.find((item) => item.id === id);
    if (!entry || entry.actual !== null) return false;
    const elapsed = (now - Date.parse(entry.at)) / 1000;
    const reported = Number.isFinite(clientSeconds) && clientSeconds >= 0 ? clientSeconds : MAX_TURN_SECONDS;
    const seconds = Math.min(MAX_TURN_SECONDS, Math.max(reported, elapsed));
    entry.seconds = Math.ceil(seconds);
    entry.actual = Math.min(entry.reserved, costOf(seconds));
    save(ledger);
    return true;
  });
}

const round = (value: number) => Math.round(value * 10000) / 10000;
