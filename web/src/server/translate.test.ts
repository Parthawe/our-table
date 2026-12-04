import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readCaption, translateCaption } from "./translate.ts";
import { CAPTIONS_PER_VISITOR, PER_VISITOR, limitVisitor, resetVisitorLimits } from "./visitor-limit.ts";
import { POST } from "../app/api/live/translate/route.ts";

const local = (body: unknown, headers: Record<string, string> = {}) => new Request("http://127.0.0.1:3000/api/live/translate", {
  method: "POST", headers: { "content-type": "application/json", host: "127.0.0.1:3000", ...headers }, body: JSON.stringify(body),
});

const withEnv = async (vars: Record<string, string | undefined>, work: () => Promise<void>) => {
  const previous = Object.fromEntries(Object.keys(vars).map((key) => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(vars)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    await work();
  } finally {
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
};

test("a caption names two known languages and stays short", () => {
  assert.deepEqual(readCaption({ text: "  My dad's   fried fish ", from: "en", to: "mr" }), { text: "My dad's fried fish", from: "en", to: "mr" });
  assert.throws(() => readCaption({ text: "hola", from: "es", to: "fr" }), /Unknown caption language/);
  assert.throws(() => readCaption({ text: "   ", from: "en", to: "mr" }), /empty/);
  assert.throws(() => readCaption({ text: "a".repeat(401), from: "en", to: "mr" }), /at most 400/);
  assert.doesNotThrow(() => readCaption({ text: "a".repeat(400), from: "en", to: "mr" }));
});

test("the same language needs no call; another asks Claude once, briefly", async () => {
  const calls: { route: string; user: string; maxTokens: number; effort: string }[] = [];
  const fake = async (options: { route: string; user: string; maxTokens: number; effort: "low" | "medium" | "high" }) => {
    calls.push(options);
    return { text: "  माझ्या बाबांचा   तळलेला मासा " };
  };
  assert.deepEqual(await translateCaption({ text: "My dad's fried fish", from: "en", to: "en" }, fake as never), { text: "My dad's fried fish" });
  assert.equal(calls.length, 0);
  assert.deepEqual(await translateCaption({ text: "My dad's fried fish", from: "en", to: "mr" }, fake as never), { text: "माझ्या बाबांचा तळलेला मासा" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].route, "translate");
  assert.equal(calls[0].effort, "low");
  assert.ok(calls[0].maxTokens <= 700);
  assert.match(calls[0].user, /<said language="English" translate_into="Marathi">\nMy dad's fried fish\n<\/said>/);
});

test("the route refuses foreign origins and long text, and answers the same language without a call", async () => {
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = (async () => { fetched += 1; throw new Error("no network in tests"); }) as typeof fetch;
  try {
    await withEnv({ OUR_TABLE_PUBLIC_DEMO: undefined, OUR_TABLE_HOSTED: undefined, OUR_TABLE_OPEN: undefined }, async () => {
      const foreign = await POST(local({ requestId: "caption-test-1", text: "hello", from: "en", to: "mr" }, { origin: "https://foreign.example" }));
      assert.equal(foreign.status, 403);
      const long = await POST(local({ requestId: "caption-test-2", text: "word ".repeat(100), from: "en", to: "mr" }));
      assert.equal(long.status, 400);
      const same = await POST(local({ requestId: "caption-test-3", text: "Vegetable Maggi", from: "en", to: "en" }));
      assert.equal(same.status, 200);
      assert.deepEqual(await same.json(), { text: "Vegetable Maggi" });
    });
    assert.equal(fetched, 0, "nothing reached Claude");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("a translation goes through the spending ledger (Claude faked, nothing sent)", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-translate-"));
  const file = path.join(dir, "ledger.json");
  const realFetch = globalThis.fetch;
  const sent: string[] = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    sent.push(String(init?.body ?? ""));
    return Response.json({
      id: "msg_offline_test", type: "message", role: "assistant", model: "claude-haiku-5-5",
      content: [{ type: "text", text: JSON.stringify({ text: "Did he make this dish up himself?" }) }],
      stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 310, output_tokens: 22 },
    });
  }) as typeof fetch;
  try {
    await withEnv({
      ANTHROPIC_API_KEY: "offline-test-key-not-real", OUR_TABLE_LEDGER_FILE: file, OUR_TABLE_CLAUDE_BUDGET_USD: undefined,
      OUR_TABLE_PUBLIC_DEMO: undefined, OUR_TABLE_HOSTED: undefined, OUR_TABLE_OPEN: undefined,
    }, async () => {
      const response = await POST(local({ requestId: "caption-test-4", text: "हा पदार्थ त्यांनी स्वतः शोधला का?", from: "mr", to: "en" }));
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { text: "Did he make this dish up himself?" });
    });
    assert.equal(sent.length, 1);
    const entry = JSON.parse(readFileSync(file, "utf8")).entries[0];
    assert.equal(entry.route, "translate");
    assert.ok(entry.actual > 0 && entry.actual < 0.0001, `one caption costs a small fraction of a cent (${entry.actual})`);
    assert.ok(entry.reserved < 0.002, `the worst case reserved per caption stays small (${entry.reserved})`);
  } finally {
    globalThis.fetch = realFetch;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("captions have their own visitor allowance, apart from the dish's", () => {
  resetVisitorLimits();
  const from = (ip: string) => new Request("https://saidoverdinner.example/api/live/translate", { method: "POST", headers: { "cf-connecting-ip": ip } });
  for (let i = 0; i < CAPTIONS_PER_VISITOR; i += 1) limitVisitor(from("3.3.3.3"), 1000 + i, "captions");
  assert.throws(() => limitVisitor(from("3.3.3.3"), 5000, "captions"), /a lot in the last hour/);
  // The dish, symbols and words still have their own allowance.
  for (let i = 0; i < PER_VISITOR; i += 1) limitVisitor(from("3.3.3.3"), 6000 + i);
  assert.throws(() => limitVisitor(from("3.3.3.3"), 9000), /a lot in the last hour/);
  resetVisitorLimits();
});
