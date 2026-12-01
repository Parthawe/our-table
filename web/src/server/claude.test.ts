import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { structuredCall } from "./claude.ts";
import { worstCase } from "./ledger.ts";

test("a provider failure is not automatically retried and reserves schema plus UTF-8 input", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-provider-test-"));
  const file = path.join(dir, "ledger.json");
  const savedEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  let calls = 0;
  try {
    process.env.ANTHROPIC_API_KEY = "offline-test-key-not-real";
    delete process.env.OUR_TABLE_PUBLIC_DEMO;
    delete process.env.OUR_TABLE_CLAUDE_BUDGET_USD;
    process.env.OUR_TABLE_LEDGER_FILE = file;
    globalThis.fetch = async () => {
      calls += 1;
      return Response.json({ type: "error", error: { type: "api_error", message: "offline simulated failure" } }, { status: 503 });
    };
    const user = "お母さんの料理".repeat(100);
    await assert.rejects(structuredCall({ route: "compose", system: "test", user, schema: z.object({ title: z.string() }), maxTokens: 100, effort: "low" }));
    assert.equal(calls, 1, "no second billed attempt can bypass another reservation");
    const entry = JSON.parse(readFileSync(file, "utf8")).entries[0];
    assert.ok(entry.reserved > worstCase(Buffer.byteLength(user + "test", "utf8"), 100), "schema and framing must be included");
    assert.equal(entry.actual, entry.reserved, "ambiguous failure conservatively keeps the cost");
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of ["ANTHROPIC_API_KEY", "OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_CLAUDE_BUDGET_USD", "OUR_TABLE_LEDGER_FILE"]) {
      if (savedEnv[key] === undefined) delete process.env[key]; else process.env[key] = savedEnv[key];
    }
    rmSync(dir, { recursive: true, force: true });
  }
});
