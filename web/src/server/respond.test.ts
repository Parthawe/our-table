import test from "node:test";
import assert from "node:assert/strict";
import { LiveError } from "./errors.ts";
import { handle, once } from "./respond.ts";

test("once runs concurrent calls with the same request id only one time", async () => {
  let calls = 0;
  const work = async () => { calls += 1; await new Promise((resolve) => setTimeout(resolve, 5)); return { calls }; };
  const [first, second] = await Promise.all([once("compose-dedupe-1", work), once("compose-dedupe-1", work)]);
  assert.equal(calls, 1);
  assert.equal(first, second);
  // A finished success is reused too, so a double click after completion doesn't pay again.
  assert.equal(await once("compose-dedupe-1", work), first);
  assert.equal(calls, 1);
});

test("once allows a deliberate retry after a failure", async () => {
  let calls = 0;
  const failing = async () => { calls += 1; throw new LiveError("nope"); };
  await assert.rejects(once("story-retry-0001", failing), LiveError);
  await assert.rejects(once("story-retry-0001", failing), LiveError);
  assert.equal(calls, 2);
  assert.equal(await once("story-retry-0001", async () => "ok"), "ok");
});

test("cache pressure never evicts a request that is still running", async () => {
  let rejectOld!: (error: Error) => void;
  const old = once("moma-stale-0001", () => new Promise<string>((_, reject) => { rejectOld = reject; }));
  // Completed requests may be evicted; this unresolved request must stay.
  for (let index = 0; index < 201; index += 1) await once(`filler-${String(index).padStart(4, "0")}`, async () => index);
  let calls = 0;
  const duplicate = once("moma-stale-0001", async () => { calls += 1; return "fresh"; });
  assert.equal(duplicate, old);
  rejectOld(new Error("old call failed"));
  await assert.rejects(old);
  await assert.rejects(duplicate);
  await once("moma-stale-0001", async () => { calls += 1; return "retry"; });
  assert.equal(calls, 1);
});

test("request ids are scoped by route and conflicting input is rejected", async () => {
  const id = "scoped-request-001";
  assert.equal(await once(id, async () => "plate", { scope: "compose", input: { meal: "fish" } }), "plate");
  assert.equal(await once(id, async () => "layer", { scope: "story", input: { meal: "fish" } }), "layer");
  assert.throws(() => once(id, async () => "wrong plate", { scope: "compose", input: { meal: "bread" } }), /different input/);
});

test("once rejects a missing or malformed request id", () => {
  for (const key of [undefined, 42, "short", "Has Capitals-123", "x".repeat(81)]) {
    assert.throws(() => once(key, async () => 1), LiveError);
  }
});

test("handle returns LiveError messages and hides other errors", async () => {
  const post = (body: string) => new Request("http://127.0.0.1/api", { method: "POST", headers: { "content-type": "application/json" }, body });
  const bad = await handle(post("not json"), async () => 1);
  assert.equal(bad.status, 400);
  const refused = await handle(post("{}"), async () => { throw new LiveError("Over budget.", 402); });
  assert.equal(refused.status, 402);
  assert.deepEqual(await refused.json(), { error: "Over budget." });
  const originalError = console.error;
  console.error = () => {};
  try {
    const crashed = await handle(post("{}"), async () => { throw new Error("secret story text"); });
    assert.equal(crashed.status, 500);
    assert.doesNotMatch(await crashed.text(), /secret/);
  } finally {
    console.error = originalError;
  }
  const ok = await handle(post('{"a":1}'), async (body) => body);
  assert.deepEqual(await ok.json(), { a: 1 });
});

test("foreign sites, remote hosts, simple text posts and arrays cannot invoke local work", async () => {
  for (const request of [
    new Request("http://127.0.0.1/api", { method: "POST", headers: { "content-type": "application/json", origin: "https://foreign.example" }, body: "{}" }),
    new Request("http://127.0.0.1/api", { method: "POST", headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" }, body: "{}" }),
    new Request("https://hosted.example/api", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }),
    new Request("http://127.0.0.1/api", { method: "POST", body: "{}" }),
    new Request("http://127.0.0.1/api", { method: "POST", headers: { "content-type": "application/json" }, body: "[]" }),
  ]) {
    let called = false;
    const response = await handle(request, async () => { called = true; });
    assert.ok(response.status >= 400);
    assert.equal(called, false);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
});
