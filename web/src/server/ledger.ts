import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

// Cumulative Claude spend for the pilot. It never resets monthly, counts
// in-flight work as reserved, and blocks a request whose worst case would
// exceed the allowance. Stores costs and route names only, never story text.

const HARD_CAP_USD = 1.5; // Parth's approved Claude allocation within the $5 pilot.
// OUR_TABLE_LEDGER_FILE exists so tests can use a temporary ledger. Leave it unset in real use.
// The ledger is runtime data, so the fs calls below tell Turbopack not to trace this path.
const ledgerFile = () => process.env.OUR_TABLE_LEDGER_FILE || path.join(process.cwd(), ".data", "claude-ledger.json");

type Entry = { id: string; route: string; at: string; model: string; reserved: number; actual: number | null; input_tokens?: number; output_tokens?: number };
type Ledger = { version: 1; entries: Entry[] };

// Public list prices per million tokens, checked November 30, 2026.
const PRICES: Record<string, { input: number; output: number }> = {
  // Haiku 5.5 rates apply to prompts up to 100,000 tokens; ours are a few thousand.
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-4-8": { input: 5, output: 25 },
};
export const PRICED_MODEL = "claude-haiku-5-5";

export function budgetLimit() {
  const requested = Number(process.env.OUR_TABLE_CLAUDE_BUDGET_USD);
  return Number.isFinite(requested) && requested > 0 ? Math.min(requested, HARD_CAP_USD) : HARD_CAP_USD;
}

function load(): Ledger {
  try {
    const parsed = JSON.parse(readFileSync(/*turbopackIgnore: true*/ ledgerFile(), "utf8")) as Ledger;
    if (parsed.version === 1 && Array.isArray(parsed.entries)) return parsed;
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

export function budgetStatus() {
  const { spent, reserved } = totals(load());
  const limit = budgetLimit();
  return { limit, spent: round(spent), reserved: round(reserved), remaining: round(Math.max(0, limit - spent - reserved)) };
}

// Serialize ledger changes within this server process.
let queue: Promise<unknown> = Promise.resolve();
function locked<T>(work: () => T): Promise<T> {
  const next = queue.then(work, work);
  queue = next.catch(() => undefined);
  return next;
}

export function worstCase(inputChars: number, maxTokens: number) {
  const price = PRICES[PRICED_MODEL];
  const inputTokens = Math.ceil(inputChars / 3) + 2000; // system prompt, schema, and margin
  return (inputTokens * price.input + maxTokens * price.output) / 1_000_000;
}

export function reserve(route: string, amount: number) {
  return locked(() => {
    const ledger = load();
    const { spent, reserved } = totals(ledger);
    if (spent + reserved + amount > budgetLimit()) {
      throw new BudgetError("The Claude pilot allowance can't cover this request, so it wasn't sent.");
    }
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    ledger.entries.push({ id, route, at: new Date().toISOString(), model: PRICED_MODEL, reserved: amount, actual: null });
    save(ledger);
    return id;
  });
}

export function settle(id: string, result: { model?: string; input_tokens?: number; output_tokens?: number } | "unbilled" | "unknown") {
  return locked(() => {
    const ledger = load();
    const entry = ledger.entries.find((item) => item.id === id);
    if (!entry || entry.actual !== null) return;
    if (result === "unbilled") entry.actual = 0;
    else if (result === "unknown") entry.actual = entry.reserved; // assume the worst when billing is unclear
    else {
      const price = result.model ? PRICES[result.model] : undefined;
      entry.model = result.model ?? entry.model;
      entry.input_tokens = result.input_tokens;
      entry.output_tokens = result.output_tokens;
      entry.actual = price && result.input_tokens !== undefined && result.output_tokens !== undefined
        ? (result.input_tokens * price.input + result.output_tokens * price.output) / 1_000_000
        : entry.reserved;
    }
    save(ledger);
  });
}

const round = (value: number) => Math.round(value * 10000) / 10000;
