import test from "node:test";
import assert from "node:assert/strict";
import { makePhoneCode } from "./phone-code.ts";
const code = { url: "http://127.0.0.1/k/fictional", qr: { size: 21, d: "M0 0h1v1z" } };

test("a failed or absent code becomes a visible retryable result", async () => {
  assert.deepEqual(await makePhoneCode(async () => { throw Error("Fictional network failure"); }), { state: "error", error: "Fictional network failure" });
  assert.equal((await makePhoneCode(async () => null)).state, "error");
});
test("retry repeats only the phone request, without saving a plate or generating food", async () => {
  let attempts = 0;
  const request = async () => { if (++attempts === 1) throw Error("first failure"); return code; };
  assert.equal((await makePhoneCode(request)).state, "error");
  assert.deepEqual(await makePhoneCode(request), { state: "ready", keepsake: code });
  assert.equal(attempts, 2);
});

test("a stalled phone request times out rather than waiting forever", async () => {
  const result = await makePhoneCode(() => new Promise(() => {}), 5);
  assert.equal(result.state, "error");
  if (result.state === "error") assert.match(result.error, /too long/);
});
