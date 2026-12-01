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
  assert.throws(budgetLimit, BudgetError);
  freshLedger("0");
  assert.equal(budgetLimit(), 0);
  freshLedger("invalid");
  assert.throws(budgetLimit, BudgetError);
});

test("reserve holds the worst case and settle records the actual cost", async () => {
  const file = freshLedger();
  const id = await reserve("compose", 0.2);
  assert.deepEqual(budgetStatus(), { limit: 1.5, spent: 0, reserved: 0.2, remaining: 1.3 });
  // Haiku 5.5 at $0.10 in / $0.50 out per million tokens.
  await settle(id, { model: "claude-haiku-5-5", input_tokens: 10_000, output_tokens: 5_000 });
  assert.deepEqual(budgetStatus(), { limit: 1.5, spent: 0.0035, reserved: 0, remaining: 1.4965 });
  const stored = JSON.parse(readFileSync(file, "utf8"));
  assert.equal(stored.entries.length, 1);
  assert.deepEqual(Object.keys(stored.entries[0]).sort(), ["actual", "at", "attempts", "id", "input_tokens", "model", "output_tokens", "reserved", "route"]);
  // Settling twice changes nothing.
  await settle(id, "unknown");
  assert.equal(budgetStatus().spent, 0.0035);
});

test("an unpriced model or missing usage is charged the full reservation", async () => {
  freshLedger();
  const a = await reserve("story", 0.1);
  await settle(a, { model: "some-other-model", input_tokens: 1, output_tokens: 1 });
  const b = await reserve("story", 0.05);
  await settle(b, { model: "claude-haiku-5-5" });
  const c = await reserve("story", 0.02);
  await settle(c, "unknown");
  assert.equal(budgetStatus().spent, 0.17);
});

test("an unknown model is charged at the highest listed rate when that beats the reservation, and is recorded", async () => {
  const file = freshLedger();
  const id = await reserve("compose", 0.05);
  // Highest listed rate is $15 in / $75 out: 10,000 in + 5,000 out = $0.525.
  await settle(id, { model: "claude-newmodel-9", input_tokens: 10_000, output_tokens: 5_000 });
  assert.equal(budgetStatus().spent, 0.525);
  const [entry] = JSON.parse(readFileSync(file, "utf8")).entries;
  assert.deepEqual(entry.unpriced_models, ["claude-newmodel-9"]);
  assert.equal(entry.model, "claude-newmodel-9");
});

test("every attempt listed in usage.iterations is charged at its own model's price", async () => {
  const file = freshLedger();
  const id = await reserve("story", 0.3);
  await settle(id, {
    // Top-level usage may cover only the last attempt; iterations list both.
    model: "claude-sonnet-5", input_tokens: 4_000, output_tokens: 2_000,
    iterations: [
      { model: "claude-haiku-5-5", input_tokens: 4_000, output_tokens: 100 },
      { model: "claude-sonnet-5-20260101", input_tokens: 4_000, output_tokens: 2_000 }, // dated id still priced
    ],
  });
  // (4000*0.1 + 100*0.5 + 4000*2 + 2000*10) / 1e6 = 0.02845
  assert.equal(budgetStatus().spent, 0.0285);
  const [entry] = JSON.parse(readFileSync(file, "utf8")).entries;
  assert.deepEqual([entry.attempts, entry.input_tokens, entry.output_tokens, entry.unpriced_models], [2, 8_000, 2_100, undefined]);
});

test("Haiku 5.5 prompts over 100,000 tokens use the higher long-prompt rate", async () => {
  freshLedger();
  const short = await reserve("compose", 0.1);
  await settle(short, { model: "claude-haiku-5-5", input_tokens: 100_000, output_tokens: 1_000 });
  assert.equal(budgetStatus().spent, 0.0105); // 100000*0.1 + 1000*0.5
  const long = await reserve("compose", 0.1);
  await settle(long, { model: "claude-haiku-5-5", input_tokens: 100_001, output_tokens: 1_000 });
  assert.equal(budgetStatus().spent, 0.0105 + 0.0525); // 100001*0.5 + 1000*2.5, rounded
});

test("an attempt on an unpriced model never charges less than the reservation", async () => {
  const file = freshLedger();
  const id = await reserve("story", 0.2);
  await settle(id, {
    model: "claude-mystery",
    iterations: [
      { model: "claude-haiku-5-5", input_tokens: 1_000, output_tokens: 10 },
      { model: null, input_tokens: 1_000, output_tokens: 500 }, // falls back to the response model
    ],
  });
  assert.equal(budgetStatus().spent, 0.2);
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).entries[0].unpriced_models, ["claude-mystery"]);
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

test("reservation uses byte bounds, schema/framing overhead, and long-prompt rates", () => {
  assert.equal(worstCase(3000, 16000), ((3000 + 4096) * 0.1 + 16000 * 0.5) / 1_000_000);
  assert.equal(worstCase(100_000, 16000), ((100_000 + 4096) * 0.5 + 16000 * 2.5) / 1_000_000);
  assert.throws(() => worstCase(NaN, 16000), BudgetError);
});

test("invalid reservations and corrupt numeric entries fail closed without overwriting", async () => {
  const file = freshLedger();
  for (const amount of [NaN, Infinity, -0.5, 0]) await assert.rejects(reserve("compose", amount), BudgetError);
  for (const entry of [
    { id: "test", route: "compose", at: "now", model: "claude-haiku-5-5", reserved: -1, actual: null },
    { id: "test", route: "compose", at: "now", model: "claude-haiku-5-5", reserved: 0.1 },
    { id: "test", route: "compose", at: "now", model: "claude-haiku-5-5", reserved: 0.1, actual: "oops" },
    null,
  ]) {
    const text = JSON.stringify({ version: 1, entries: [entry] });
    writeFileSync(file, text);
    await assert.rejects(reserve("compose", 0.01), BudgetError);
    assert.equal(readFileSync(file, "utf8"), text);
  }
});

test("another process's ledger lock blocks a reservation without changing its file", async () => {
  const file = freshLedger();
  writeFileSync(`${file}.lock`, "owned by another process");
  await assert.rejects(reserve("compose", 0.01), /locked by another update/);
  assert.equal(readFileSync(`${file}.lock`, "utf8"), "owned by another process");
  assert.throws(() => readFileSync(file), { code: "ENOENT" });
});
