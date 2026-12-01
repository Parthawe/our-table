import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { issueSpeechTicket } from "./deepgram.ts";
import { reserveTurn, settleTurn, speechBudgetStatus, SpeechBudgetError } from "./speech-ledger.ts";

test("invalid speech costs block status, reservation, settlement and token dispatch without rewriting evidence", async () => {
  const root = mkdtempSync(path.join(tmpdir(), "our-table-corrupt-speech-"));
  const keys = ["OUR_TABLE_SPEECH_LEDGER_FILE", "OUR_TABLE_DEEPGRAM_BUDGET_USD", "OUR_TABLE_PUBLIC_DEMO", "DEEPGRAM_API_KEY"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const good = { id: "test-entry", turn: "meal_a", at: "2026-12-01T12:00:00.000Z", reserved: 0.08, actual: 0.02 };
  let grants = 0;
  const neverGrant = (async () => { grants += 1; throw new Error("A damaged ledger must stop before dispatch."); }) as typeof fetch;
  try {
    process.env.OUR_TABLE_SPEECH_LEDGER_FILE = path.join(root, "ledger.json");
    process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD = "2";
    process.env.OUR_TABLE_PUBLIC_DEMO = "0";
    process.env.DEEPGRAM_API_KEY = "fictional-test-key";
    const entries = [
      [{ ...good, actual: -10 }], // The review reproduction: $12 remaining against a $2 limit.
      [{ ...good, actual: "-10" }],
      [{ ...good, actual: undefined }],
      [{ ...good, seconds: -1 }],
      [{ ...good, actual: Number.MAX_VALUE }, { ...good, id: "second", actual: Number.MAX_VALUE }],
    ];
    const files = entries.map((items) => JSON.stringify({ version: 1, entries: items }));
    files.push('{"version":1,"entries":[{"id":"test-entry","turn":"meal_a","at":"2026-12-01T12:00:00.000Z","reserved":0.08,"actual":1e309}]}');
    for (const contents of files) {
      writeFileSync(process.env.OUR_TABLE_SPEECH_LEDGER_FILE, contents);
      assert.throws(speechBudgetStatus, SpeechBudgetError);
      await assert.rejects(reserveTurn("meal_b"), SpeechBudgetError);
      await assert.rejects(settleTurn("test-entry", 0), SpeechBudgetError);
      await assert.rejects(issueSpeechTicket("meal_a", neverGrant), (error: { status?: number }) => error.status === 402);
      assert.equal(readFileSync(process.env.OUR_TABLE_SPEECH_LEDGER_FILE, "utf8"), contents);
    }
    assert.equal(grants, 0, "no token request reaches Deepgram");
  } finally {
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(root, { recursive: true, force: true });
  }
});
