import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { issueSpeechTicket } from "./deepgram.ts";
import { speechBudgetLimit } from "./speech-ledger.ts";

test("zero or invalid speech allowances reject before a token request or ledger write", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "our-table-stopped-speech-"));
  const keys = ["OUR_TABLE_SPEECH_LEDGER_FILE", "OUR_TABLE_DEEPGRAM_BUDGET_USD", "OUR_TABLE_PUBLIC_DEMO", "DEEPGRAM_API_KEY"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  let grants = 0;
  const neverGrant = (async () => { grants += 1; throw new Error("Stopped speech must never dispatch."); }) as typeof fetch;
  try {
    const file = path.join(root, "ledger.json");
    process.env.OUR_TABLE_SPEECH_LEDGER_FILE = file;
    process.env.OUR_TABLE_PUBLIC_DEMO = "0";
    process.env.DEEPGRAM_API_KEY = "fictional-test-key";
    for (const value of ["0", " 0 ", "0.0", "-1", "two dollars", "NaN", "Infinity", "-Infinity"]) {
      process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD = value;
      if (Number(value) === 0) assert.equal(speechBudgetLimit(), 0);
      await assert.rejects(issueSpeechTicket("meal_a", neverGrant), (error: { status?: number }) => error.status === 402, value);
      assert.equal(existsSync(file), false, "a denied request does not create a ledger");
      assert.deepEqual(readdirSync(root), [], "temporary lock files are released");
    }
    assert.equal(grants, 0);
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(root, { recursive: true, force: true });
  }
});
