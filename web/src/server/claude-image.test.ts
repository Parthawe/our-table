import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { z } from "zod";
import { structuredCall } from "./claude.ts";
import { worstCase } from "./ledger.ts";

// Its own file, so the Anthropic client is created with this test's fetch.
test("an image reference is sent before the text and its tokens are reserved", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-provider-test-"));
  const file = path.join(dir, "ledger.json");
  const savedEnv = { ...process.env };
  const originalFetch = globalThis.fetch;
  let body: { messages: { content: { type: string; source?: { media_type: string } }[] }[] } | null = null;
  try {
    process.env.ANTHROPIC_API_KEY = "offline-test-key-not-real";
    delete process.env.OUR_TABLE_PUBLIC_DEMO;
    delete process.env.OUR_TABLE_CLAUDE_BUDGET_USD;
    process.env.OUR_TABLE_LEDGER_FILE = file;
    globalThis.fetch = async (_input: RequestInfo | URL, init?: RequestInit) => {
      body = JSON.parse(String(init?.body));
      return Response.json({ type: "error", error: { type: "api_error", message: "offline simulated failure" } }, { status: 503 });
    };
    const user = "two meal memories";
    await assert.rejects(structuredCall({ route: "compose", system: "test", user, images: [{ mediaType: "image/webp", data: "UklGRg==", tokens: 1600 }],
      schema: z.object({ title: z.string() }), maxTokens: 100, effort: "low" }));
    const content = body!.messages[0].content;
    assert.deepEqual(content.map((block) => block.type), ["image", "text"]);
    assert.equal(content[0].source?.media_type, "image/webp");
    const entry = JSON.parse(readFileSync(file, "utf8")).entries[0];
    assert.ok(entry.reserved > worstCase(Buffer.byteLength(user + "test", "utf8") + 1600, 100), "the image's tokens are reserved");
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of ["ANTHROPIC_API_KEY", "OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_CLAUDE_BUDGET_USD", "OUR_TABLE_LEDGER_FILE"]) {
      if (savedEnv[key] === undefined) delete process.env[key]; else process.env[key] = savedEnv[key];
    }
    rmSync(dir, { recursive: true, force: true });
  }
});
