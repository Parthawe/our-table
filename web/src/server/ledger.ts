import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { serialized } from "./file-lock.ts";
import { carriedSpend, recordSpend } from "./spend-online.ts";

// Cumulative Claude spend for the pilot. It never resets monthly, counts
// in-flight work as reserved, and blocks a request whose worst case would
// exceed the allowance. Stores costs and route names only, never story text.

const HARD_CAP_USD = 1.5; // Parth's approved Claude allocation within the $5 pilot.
// OUR_TABLE_LEDGER_FILE exists so tests can use a temporary ledger. Leave it unset in real use.
// The ledger is runtime data, so the fs calls below tell Turbopack not to trace this path.
const ledgerFile = () => process.env.OUR_TABLE_LEDGER_FILE || path.join(process.cwd(), ".data", "claude-ledger.json");

type Entry = {
  id: string; route: string; at: string; model: string; reserved: number; actual: number | null;
  input_tokens?: number; output_tokens?: number;
  attempts?: number; // more than one when usage.iterations lists several model attempts
  unpriced_models?: string[]; // charged at the highest listed rate, never less than the reservation
};
type Ledger = { version: 1; entries: Entry[] };

// Public list prices per million tokens (platform.claude.com/docs/en/about-claude/pricing),
// checked November 30, 2026. Covers the requested model and the rest of the current lineup,
// so a response from any other current model is still charged at its own price.
const PRICES: Record<string, { input: number; output: number }> = {
  // Haiku 5.5's rate for prompts up to 100,000 tokens; longer prompts use LONG_PROMPT below.
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-haiku-4-5": { input: 1, output: 5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
  "claude-sonnet-4-6": { input: 3, output: 15 },
  "claude-sonnet-4-5": { input: 3, output: 15 },
  "claude-sonnet-4": { input: 3, output: 15 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-opus-4-8": { input: 5, output: 25 },
  "claude-opus-4-7": { input: 5, output: 25 },
  "claude-opus-4-6": { input: 5, output: 25 },
  "claude-opus-4-5": { input: 5, output: 25 },
  "claude-opus-4-1": { input: 15, output: 75 },
  "claude-opus-4": { input: 15, output: 75 },
  "claude-fable-5-2": { input: 8, output: 40 },
  "claude-mythos-5-2": { input: 8, output: 40 },
  "claude-fable-5-1": { input: 10, output: 50 },
  "claude-mythos-5-1": { input: 10, output: 50 },
  "claude-fable-5": { input: 10, output: 50 },
  "claude-mythos-5": { input: 10, output: 50 },
};
const LONG_PROMPT: Record<string, { over: number; input: number; output: number }> = {
  "claude-haiku-5-5": { over: 100_000, input: 0.5, output: 2.5 },
};
// A model missing from the table is charged at the most expensive listed rate.
const HIGHEST = Object.values(PRICES).reduce((top, price) => ({ input: Math.max(top.input, price.input), output: Math.max(top.output, price.output) }));
// Response model ids may carry a date suffix, e.g. claude-haiku-5-5-20260101.
function priceOf(model: string, inputTokens: number) {
  const name = PRICES[model] ? model : model.replace(/-\d{8}$/, "");
  const long = LONG_PROMPT[name];
  return long && inputTokens > long.over ? long : PRICES[name];
}
export const PRICED_MODEL = "claude-haiku-5-5";

export function budgetLimit() {
  if (process.env.OUR_TABLE_CLAUDE_BUDGET_USD === undefined) return HARD_CAP_USD;
  const requested = Number(process.env.OUR_TABLE_CLAUDE_BUDGET_USD);
  if (!Number.isFinite(requested) || requested < 0 || !process.env.OUR_TABLE_CLAUDE_BUDGET_USD.trim()) throw new BudgetError("The configured Claude allowance is invalid. Live calls are blocked.");
  return Math.min(requested, HARD_CAP_USD);
}

function validLedger(value: unknown): value is Ledger {
  if (!value || typeof value !== "object") return false;
  const ledger = value as Ledger;
  if (ledger.version !== 1 || !Array.isArray(ledger.entries)) return false;
  const ids = new Set<string>();
  return ledger.entries.every((entry) => {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || !entry.id || ids.has(entry.id) ||
        typeof entry.route !== "string" || typeof entry.at !== "string" || typeof entry.model !== "string" ||
        !isMoney(entry.reserved) || !(entry.actual === null || isMoney(entry.actual))) return false;
    ids.add(entry.id);
    return true;
  }) && isMoney(ledger.entries.reduce((sum, entry) => sum + (entry.actual ?? entry.reserved), 0));
}

const isMoney = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

function load(): Ledger {
  try {
    const parsed = JSON.parse(readFileSync(/*turbopackIgnore: true*/ ledgerFile(), "utf8")) as Ledger;
    if (validLedger(parsed)) return parsed;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { version: 1, entries: [] };
  }
  // A corrupt ledger must not silently reset spending to zero.
  throw new BudgetError("The local spending ledger could not be read. Live calls are blocked until it is checked.");
}

function save(ledger: Ledger) {
  const file = ledgerFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  writeFileSync(temp, JSON.stringify(ledger, null, 2));
  renameSync(temp, file);
}

export class BudgetError extends Error {}

function totals(ledger: Ledger) {
  let spent = 0, reserved = 0;
  for (const entry of ledger.entries) {
    if (entry.actual === null) reserved += entry.reserved;
    else spent += entry.actual;
  }
  return { spent, reserved };
}

// carried: what earlier runs of the online copy spent (spend-online.ts). 0 everywhere else.
export function budgetStatus(carried = 0) {
  const { spent: thisRun, reserved } = totals(load());
  const spent = thisRun + carried;
  const limit = budgetLimit();
  return { limit, spent: round(spent), reserved: round(reserved), remaining: round(Math.max(0, limit - spent - reserved)) };
}

// Serialize ledger changes within this server process and across processes sharing .data/.
const locked = serialized(() => `${ledgerFile()}.lock`, {
  busy: () => new BudgetError("The spending ledger is locked by another update. Check it before another call."),
});

export function worstCase(inputBytes: number, maxTokens: number) {
  if (!Number.isSafeInteger(inputBytes) || inputBytes < 0 || !Number.isSafeInteger(maxTokens) || maxTokens <= 0) throw new BudgetError("Invalid request cost estimate.");
  // UTF-8 bytes (including the output schema), not an English chars/3 guess.
  // Reserve additional framing overhead and use the long-prompt tariff if needed.
  const inputTokens = inputBytes + 4096;
  const price = priceOf(PRICED_MODEL, inputTokens)!;
  return (inputTokens * price.input + maxTokens * price.output) / 1_000_000;
}

export async function reserve(route: string, amount: number) {
  let carried: number;
  try { carried = await carriedSpend(); }
  catch { throw new BudgetError("The spending record couldn't be read, so this request wasn't sent."); }
  return locked(() => {
    if (!isMoney(amount) || amount <= 0) throw new BudgetError("Invalid request reservation. Nothing was sent.");
    const ledger = load();
    const { spent, reserved } = totals(ledger);
    if (carried + spent + reserved + amount > budgetLimit()) {
      throw new BudgetError("The Claude pilot allowance can't cover this request, so it wasn't sent.");
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    ledger.entries.push({ id, route, at: new Date().toISOString(), model: PRICED_MODEL, reserved: amount, actual: null });
    save(ledger);
    return id;
  });
}

// One model attempt. When usage.iterations is present (server-side fallbacks, compaction), the
// top-level usage may cover only the last attempt, so every listed attempt is counted.
export type Attempt = { model?: string | null; input_tokens?: number; output_tokens?: number };
export type Usage = Attempt & { iterations?: Attempt[] | null };

export async function settle(id: string, result: Usage | "unbilled" | "unknown") {
  const settled = await settleLocally(id, result);
  if (!settled) return;
  // Also kept in the database, so the next run starts from this total rather than zero.
  try { await recordSpend(settled.id, settled.route, settled.actual); }
  catch (error) { console.error("Couldn't record Claude spending in the database:", (error as Error).name); }
}

function settleLocally(id: string, result: Usage | "unbilled" | "unknown") {
  return locked((): { id: string; route: string; actual: number } | undefined => {
    const ledger = load();
    const entry = ledger.entries.find((item) => item.id === id);
    if (!entry || entry.actual !== null) return;
    if (result === "unbilled") entry.actual = 0;
    else if (result === "unknown") entry.actual = entry.reserved; // assume the worst when billing is unclear
    else {
      const attempts = result.iterations?.length ? result.iterations : [result];
      entry.model = result.model ?? entry.model;
      entry.attempts = attempts.length;
      const counted = attempts.every((attempt) => isCount(attempt.input_tokens) && isCount(attempt.output_tokens));
      entry.input_tokens = counted ? attempts.reduce((sum, attempt) => sum + attempt.input_tokens!, 0) : undefined;
      entry.output_tokens = counted ? attempts.reduce((sum, attempt) => sum + attempt.output_tokens!, 0) : undefined;
      if (!counted) entry.actual = entry.reserved;
      else {
        const unpriced = new Set<string>();
        let cost = 0;
        for (const attempt of attempts) {
          const model = attempt.model ?? result.model ?? "";
          let price = priceOf(model, attempt.input_tokens!);
          if (!price) { unpriced.add(model || "unreported"); price = HIGHEST; }
          cost += (attempt.input_tokens! * price.input + attempt.output_tokens! * price.output) / 1_000_000;
        }
        if (unpriced.size) entry.unpriced_models = [...unpriced];
        entry.actual = unpriced.size ? Math.max(cost, entry.reserved) : cost;
      }
    }
    save(ledger);
    return { id: entry.id, route: entry.route, actual: entry.actual ?? 0 };
  });
}

const isCount = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const round = (value: number) => Math.round(value * 10000) / 10000;
