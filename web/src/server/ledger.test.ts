import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { BudgetError, budgetLimit, budgetStatus, reserve, settle, worstCase } from "./ledger.ts";

// Every test gets its own ledger file; web/.data is never touched.
const root = mkdtempSync(path.join(tmpdir(), "our-table-ledger-"));
let counter = 0;
function freshLedger(budget?: string) {
  const file = path.join(root, `ledger-${(counter += 1)}.json`);
  process.env.OUR_TABLE_LEDGER_FILE = file;
  if (budget === undefined) delete process.env.OUR_TABLE_CLAUDE_BUDGET_USD;
  else process.env.OUR_TABLE_CLAUDE_BUDGET_USD = budget;
  return file;
}
test.after(() => {
  delete process.env.OUR_TABLE_LEDGER_FILE;
  delete process.env.OUR_TABLE_CLAUDE_BUDGET_USD;
  rmSync(root, { recursive: true, force: true });
});

test("the limit can be lowered but never raised past $1.50", () => {
  freshLedger();
  assert.equal(budgetLimit(), 1.5);
  freshLedger("0.4");
  assert.equal(budgetLimit(), 0.4);
  freshLedger("20");
  assert.equal(budgetLimit(), 1.5);
  freshLedger("-1");
  assert.equal(budgetLimit(), 1.5);
});

test("reserve holds the worst case and settle records the actual cost", async () => {
  const file = freshLedger();
  const id = await reserve("compose", 0.2);
  assert.deepEqual(budgetStatus(), { limit: 1.5, spent: 0, reserved: 0.2, remaining: 1.3 });
  // Sonnet 5.5 at $2 in / $10 out per million tokens.
  await settle(id, { model: "claude-sonnet-5-5", input_tokens: 10_000, output_tokens: 5_000 });
  assert.deepEqual(budgetStatus(), { limit: 1.5, spent: 0.07, reserved: 0, remaining: 1.43 });
  const stored = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(stored.entries.length, 1);
  assert.deepEqual(Object.keys(stored.entries[0]).sort(), ["actual", "at", "id", "input_tokens", "model", "output_tokens", "reserved", "route"]);
  // Settling twice changes nothing.
  await settle(id, "unknown");
  assert.equal(budgetStatus().spent, 0.07);
});

test("an unpriced model or missing usage is charged the full reservation", async () => {
  freshLedger();
  const a = await reserve("story", 0.1);
  await settle(a, { model: "some-other-model", input_tokens: 1, output_tokens: 1 });
  const b = await reserve("story", 0.05);
  await settle(b, { model: "claude-sonnet-5-5" });
  const c = await reserve("story", 0.02);
  await settle(c, "unknown");
  assert.equal(budgetStatus().spent, 0.17);
});

test("a request whose worst case exceeds the remaining allowance is refused", async () => {
  freshLedger("0.5");
  await reserve("compose", 0.3);
  await assert.rejects(reserve("story", 0.21), BudgetError);
  // In-flight reservations count, so concurrent requests can't overspend together.
  const results = await Promise.allSettled([reserve("a", 0.1), reserve("b", 0.1), reserve("c", 0.1)]);
  assert.deepEqual(results.map((result) => result.status), ["fulfilled", "fulfilled", "rejected"]);
  assert.equal(budgetStatus().remaining, 0);
});

test("an unbilled failure releases its reservation", async () => {
  freshLedger("0.3");
  const id = await reserve("compose", 0.3);
  await assert.rejects(reserve("story", 0.01), BudgetError);
  await settle(id, "unbilled");
  assert.deepEqual(budgetStatus(), { limit: 0.3, spent: 0, reserved: 0, remaining: 0.3 });
  await reserve("story", 0.01);
});

test("spending never resets: a later process reading the same file sees it", async () => {
  const file = freshLedger();
  const id = await reserve("compose", 0.5);
  await settle(id, "unknown");
  // Simulate a restart or a new month: nothing in the ledger is time-windowed.
  const stored = JSON.parse(readFileSync(file, "utf8"));
  stored.entries[0].at = "2025-01-01T00:00:00.000Z";
  writeFileSync(file, JSON.stringify(stored));
  assert.equal(budgetStatus().spent, 0.5);
  await assert.rejects(reserve("compose", 1.01), BudgetError);
});

test("a corrupt or unexpected ledger blocks live calls instead of resetting to zero", async () => {
  for (const contents of ["{not json", "null", "{}", JSON.stringify({ version: 2, entries: [] }), JSON.stringify({ version: 1, entries: "x" })]) {
    const file = freshLedger();
    writeFileSync(file, contents);
    assert.throws(() => budgetStatus(), BudgetError, contents);
    await assert.rejects(reserve("compose", 0.01), BudgetError);
    assert.equal(readFileSync(file, "utf8"), contents, "the corrupt file is left for inspection");
  }
});

test("worst case counts input characters plus margin and the full output allowance", () => {
  assert.equal(worstCase(3000, 16000), ((1000 + 2000) * 2 + 16000 * 10) / 1_000_000);
});
