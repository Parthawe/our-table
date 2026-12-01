import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { MAX_TURN_SECONDS, RATE_PER_MINUTE, reserveTurn, settleTurn, speechBudgetLimit, speechBudgetStatus, turnReservation, SpeechBudgetError } from "./speech-ledger.ts";
import { issueSpeechTicket } from "./deepgram.ts";
import { POST as tokenRoute } from "../app/api/live/speech/token/route.ts";
import nextConfig from "../../next.config.ts";

// No Deepgram call is made: the grant endpoint is a stub, and every ledger is a temporary file.
const root = mkdtempSync(path.join(tmpdir(), "our-table-speech-"));
let counter = 0;
function fresh(budget?: string) {
  const file = path.join(root, `speech-${(counter += 1)}.json`);
  process.env.OUR_TABLE_SPEECH_LEDGER_FILE = file;
  if (budget === undefined) delete process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD;
  else process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD = budget;
  return file;
}
const savedKey = process.env.DEEPGRAM_API_KEY;
const savedDemo = process.env.OUR_TABLE_PUBLIC_DEMO;
test.after(() => {
  delete process.env.OUR_TABLE_SPEECH_LEDGER_FILE;
  delete process.env.OUR_TABLE_DEEPGRAM_BUDGET_USD;
  if (savedKey === undefined) delete process.env.DEEPGRAM_API_KEY; else process.env.DEEPGRAM_API_KEY = savedKey;
  if (savedDemo === undefined) delete process.env.OUR_TABLE_PUBLIC_DEMO; else process.env.OUR_TABLE_PUBLIC_DEMO = savedDemo;
  rmSync(root, { recursive: true, force: true });
});

const tokenRequest = (turn: string) => new Request("http://127.0.0.1/api/live/speech/token", {
  method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turn }),
});

test("the speech allowance is $2, can be lowered, and never raised", () => {
  fresh();
  assert.equal(speechBudgetLimit(), 2);
  fresh("0.5");
  assert.equal(speechBudgetLimit(), 0.5);
  fresh("9");
  assert.equal(speechBudgetLimit(), 2);
  fresh("");
  assert.equal(speechBudgetLimit(), 2, "blank is the same as unset");
  assert.equal(RATE_PER_MINUTE, 0.02);
  assert.equal(turnReservation(), MAX_TURN_SECONDS / 60 * 0.02);
});

test("a turn reserves its worst case before a stream opens and settles on close", async () => {
  const file = fresh();
  const at = Date.now();
  const id = await reserveTurn("meal_a");
  assert.deepEqual(speechBudgetStatus(), { limit: 2, spent: 0, reserved: 0.08, remaining: 1.92, rate_per_minute: 0.02 });
  // 90 streamed seconds, settled 30 s after the reservation: charged 90 s.
  await settleTurn(id, 90, at + 30_000);
  assert.deepEqual(speechBudgetStatus(), { limit: 2, spent: 0.03, reserved: 0, remaining: 1.97, rate_per_minute: 0.02 });
  const stored = JSON.parse(readFileSync(file, "utf8"));
  assert.deepEqual(Object.keys(stored.entries[0]).sort(), ["actual", "at", "id", "reserved", "seconds", "turn"]);
  assert.equal(await settleTurn(id, 10), false, "settling twice changes nothing");
});

test("settling charges the longer of the client's seconds and the wall clock, capped at the reservation", async () => {
  fresh();
  const a = await reserveTurn("meal_b");
  const entryTime = Date.parse(JSON.parse(readFileSync(process.env.OUR_TABLE_SPEECH_LEDGER_FILE!, "utf8")).entries[0].at);
  await settleTurn(a, 3, entryTime + 60_000); // client says 3 s, a minute passed: charge 60 s
  assert.equal(speechBudgetStatus().spent, 0.02);
  const b = await reserveTurn("meal_b");
  await settleTurn(b, Number.NaN); // unreadable seconds: charge the whole reservation
  assert.equal(speechBudgetStatus().spent, 0.1);
  const c = await reserveTurn("meal_b");
  await settleTurn(c, 10_000);
  assert.equal(speechBudgetStatus().spent, 0.18);
});

test("an allowance of 0 stops speech spending, and an unreadable one blocks it", async () => {
  fresh("0");
  assert.equal(speechBudgetLimit(), 0);
  await assert.rejects(reserveTurn("meal_a"), SpeechBudgetError);
  assert.equal(speechBudgetStatus().remaining, 0);
  for (const value of ["-1", "two dollars", "NaN"]) {
    fresh(value);
    assert.throws(() => speechBudgetLimit(), /invalid/, value);
    await assert.rejects(reserveTurn("meal_a"), SpeechBudgetError);
  }
});

test("a damaged speech ledger blocks recording instead of miscounting", async () => {
  const good = { id: "a", turn: "meal_a", at: "2026-12-01T12:00:00.000Z", reserved: 0.08, actual: 0.02, seconds: 60 };
  for (const entries of [
    [{ ...good, actual: "0.02" }],
    [{ ...good, reserved: -1, actual: null }],
    [{ ...good, reserved: "0.08", actual: null }],
    [good, { ...good }],
    [{ ...good, at: "yesterday" }],
    [{ ...good, seconds: "60" }],
    [null],
  ]) {
    const file = fresh();
    writeFileSync(file, JSON.stringify({ version: 1, entries }));
    assert.throws(() => speechBudgetStatus(), SpeechBudgetError, JSON.stringify(entries));
    await assert.rejects(reserveTurn("meal_a"), SpeechBudgetError);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")).entries, entries, "the file is left for checking");
  }
  const file = fresh();
  writeFileSync(file, JSON.stringify({ version: 1, entries: [good] }));
  assert.equal(speechBudgetStatus().spent, 0.02);
});

test("another process's speech-ledger lock blocks a reservation and leaves the lock alone", async () => {
  const file = fresh();
  writeFileSync(`${file}.lock`, "owned by another process");
  await assert.rejects(reserveTurn("meal_a"), /locked by another update/);
  assert.equal(readFileSync(`${file}.lock`, "utf8"), "owned by another process");
  rmSync(`${file}.lock`);
  await reserveTurn("meal_a");
  assert.equal(speechBudgetStatus().reserved, 0.08);
});

test("reservations stop once the allowance can't cover another full turn", async () => {
  fresh("0.2"); // room for two 4-minute turns at $0.08
  await reserveTurn("meal_a");
  await reserveTurn("meal_b");
  await assert.rejects(reserveTurn("listening_a"), SpeechBudgetError);
  assert.equal(speechBudgetStatus().reserved, 0.16);
});

test("the token route refuses without DEEPGRAM_API_KEY and reserves nothing", async () => {
  fresh();
  delete process.env.DEEPGRAM_API_KEY;
  const response = await tokenRoute(tokenRequest("meal_a"));
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /DEEPGRAM_API_KEY/);
  assert.equal(speechBudgetStatus().reserved, 0);
});

test("the token route refuses in public demo mode even with a key", async () => {
  fresh();
  process.env.DEEPGRAM_API_KEY = "test-placeholder";
  process.env.OUR_TABLE_PUBLIC_DEMO = "1";
  const response = await tokenRoute(tokenRequest("meal_a"));
  assert.equal(response.status, 503);
  delete process.env.OUR_TABLE_PUBLIC_DEMO;
  delete process.env.DEEPGRAM_API_KEY;
});

test("the token route rejects an unknown turn, such as the warm-up", async () => {
  fresh();
  process.env.DEEPGRAM_API_KEY = "test-placeholder";
  const response = await tokenRoute(tokenRequest("warmup"));
  assert.equal(response.status, 400);
  assert.equal(speechBudgetStatus().reserved, 0);
  delete process.env.DEEPGRAM_API_KEY;
});

test("a ticket uses the server key only in the grant request and returns a temporary token", async () => {
  fresh();
  process.env.DEEPGRAM_API_KEY = "test-placeholder";
  const seen: { url: string; init: RequestInit }[] = [];
  const stub = (async (url: string, init: RequestInit) => {
    seen.push({ url, init });
    return Response.json({ access_token: "temporary-jwt", expires_in: 30 });
  }) as unknown as typeof fetch;
  const ticket = await issueSpeechTicket("listening_b", stub);
  assert.equal(seen[0].url, "https://api.deepgram.com/v1/auth/grant");
  assert.equal((seen[0].init.headers as Record<string, string>).authorization, "Token test-placeholder");
  assert.deepEqual(JSON.parse(String(seen[0].init.body)), { ttl_seconds: 30 });
  assert.equal(ticket.access_token, "temporary-jwt");
  assert.ok(!JSON.stringify(ticket).includes("test-placeholder"), "the permanent key never reaches the browser");
  assert.equal(speechBudgetStatus().reserved, 0.08);
  delete process.env.DEEPGRAM_API_KEY;
});

test("a refused grant settles its reservation instead of leaving it held", async () => {
  fresh();
  process.env.DEEPGRAM_API_KEY = "test-placeholder";
  const stub = (async () => new Response("{}", { status: 403 })) as unknown as typeof fetch;
  await assert.rejects(issueSpeechTicket("meal_a", stub), /Member/);
  const status = speechBudgetStatus();
  assert.equal(status.reserved, 0);
  assert.ok(status.spent < 0.001);
  delete process.env.DEEPGRAM_API_KEY;
});

test("an exhausted allowance refuses a ticket with 402 before calling Deepgram", async () => {
  fresh("0.05");
  process.env.DEEPGRAM_API_KEY = "test-placeholder";
  let called = false;
  const stub = (async () => { called = true; return Response.json({}); }) as unknown as typeof fetch;
  await assert.rejects(issueSpeechTicket("meal_a", stub), (error: { status?: number }) => error.status === 402);
  assert.equal(called, false);
  delete process.env.DEEPGRAM_API_KEY;
});

test("the microphone is allowed only at the table; the camera stays blocked everywhere", async () => {
  const rules = await nextConfig.headers!();
  const policyFor = (route: string) => {
    let value = "";
    for (const rule of rules) {
      const matches = rule.source === "/:path*" || rule.source === route;
      const header = rule.headers.find((item) => item.key === "Permissions-Policy");
      if (matches && header) value = header.value; // Next applies the last matching entry
    }
    return value;
  };
  assert.equal(policyFor("/table-mode"), "microphone=(self), camera=()");
  for (const route of ["/", "/replay", "/operator"]) assert.equal(policyFor(route), "microphone=(), camera=()");
});
