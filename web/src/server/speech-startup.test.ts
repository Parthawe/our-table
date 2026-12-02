import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { issueSpeechTicket } from "./deepgram.ts";
import { speechBudgetStatus } from "./speech-ledger.ts";

test("a stalled grant has a server deadline and honors request cancellation without leaving a reservation open", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-grant-deadline-"));
  const keys = ["OUR_TABLE_SPEECH_LEDGER_FILE", "OUR_TABLE_PUBLIC_DEMO", "DEEPGRAM_API_KEY", "OUR_TABLE_DEEPGRAM_BUDGET_USD"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const hold = setTimeout(() => undefined, 1000);
  let calls = 0;
  const stalled = (async (_url: unknown, options?: RequestInit) => {
    calls += 1;
    return new Promise<Response>((_resolve, reject) => {
      const abort = () => reject(new Error("Fictional cancelled grant"));
      if (options?.signal?.aborted) abort();
      else options?.signal?.addEventListener("abort", abort, { once: true });
    });
  }) as typeof fetch;
  try {
    process.env.OUR_TABLE_SPEECH_LEDGER_FILE = path.join(dir, "ledger.json");
    process.env.OUR_TABLE_PUBLIC_DEMO = "0";
    process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD = "2";
    process.env.DEEPGRAM_API_KEY = "fictional-test-key";
    await assert.rejects(issueSpeechTicket("meal_a", stalled, undefined, 10), /couldn't be reached/);
    assert.equal(speechBudgetStatus().reserved, 0);
    const controller = new AbortController();
    const pending = issueSpeechTicket("meal_b", stalled, controller.signal);
    controller.abort();
    await assert.rejects(pending, /couldn't be reached/);
    assert.equal(speechBudgetStatus().reserved, 0);
    assert.equal(calls, 2);
  } finally {
    clearTimeout(hold);
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    rmSync(dir, { recursive: true, force: true });
  }
});
