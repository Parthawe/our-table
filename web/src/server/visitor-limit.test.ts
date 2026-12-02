import test from "node:test";
import assert from "node:assert/strict";
import { PER_SITE, PER_VISITOR, limitVisitor, resetVisitorLimits, visitorOf } from "./visitor-limit.ts";
import { requireLocalRequest } from "./request-policy.ts";
import { openHosted, publicPageDestination } from "./public-mode.ts";

const from = (ip: string, method = "POST") => new Request("https://saidoverdinner.example/api/live/compose", { method, headers: { "cf-connecting-ip": ip } });

const withEnv = (vars: Record<string, string | undefined>, work: () => void) => {
  const previous = Object.fromEntries(Object.keys(vars).map((key) => [key, process.env[key]]));
  try {
    for (const [key, value] of Object.entries(vars)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
    work();
  } finally {
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
};

test("a visitor is identified by Cloudflare's address first", () => {
  assert.equal(visitorOf(new Request("https://x.example", { headers: { "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9, 1.2.3.4" } })), "1.2.3.4");
  assert.equal(visitorOf(new Request("https://x.example", { headers: { "x-forwarded-for": "5.6.7.8, 10.0.0.1" } })), "5.6.7.8");
});

test("each visitor gets a limited number of paid requests an hour", () => {
  resetVisitorLimits();
  for (let i = 0; i < PER_VISITOR; i += 1) limitVisitor(from("1.1.1.1"), 1000 + i);
  assert.throws(() => limitVisitor(from("1.1.1.1"), 2000), /a lot in the last hour/);
  limitVisitor(from("2.2.2.2"), 2000); // someone else is unaffected
  limitVisitor(from("1.1.1.1"), 1000 + 60 * 60 * 1000 + 1); // an hour on, the first is free again
});

test("everyone together is capped too", () => {
  resetVisitorLimits();
  for (let i = 0; i < PER_SITE; i += 1) limitVisitor(from(`10.0.${Math.floor(i / 200)}.${i % 200}`), 1000);
  assert.throws(() => limitVisitor(from("3.3.3.3"), 1001), /very busy/);
});

test("an open hosted copy needs no passcode and limits only paid requests", () => {
  withEnv({ OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: "1", OUR_TABLE_PASSCODE: undefined, OUR_TABLE_PUBLIC_DEMO: undefined }, () => {
    resetVisitorLimits();
    assert.equal(openHosted(), true);
    for (let i = 0; i < PER_VISITOR * 2; i += 1) requireLocalRequest(from("4.4.4.4", "GET")); // reading never counts
    for (let i = 0; i < PER_VISITOR; i += 1) requireLocalRequest(from("4.4.4.4"));
    assert.throws(() => requireLocalRequest(from("4.4.4.4")), /a lot in the last hour/);
    // A request from another site is still refused.
    assert.throws(() => requireLocalRequest(new Request("https://saidoverdinner.example/api/live/compose", { method: "POST", headers: { origin: "https://evil.example" } })), /must come from this table/);
  });
});

test("without the open switch a hosted copy still needs its passcode", () => {
  withEnv({ OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: undefined, OUR_TABLE_PASSCODE: "test-passcode", OUR_TABLE_PUBLIC_DEMO: undefined }, () => {
    assert.equal(openHosted(), false);
    assert.throws(() => requireLocalRequest(from("5.5.5.5")), /needs its passcode/);
  });
});

test("the open site sends visitors away from the staff page but keeps the table", () => {
  withEnv({ OUR_TABLE_HOSTED: "1", OUR_TABLE_OPEN: "1", OUR_TABLE_PUBLIC_DEMO: undefined }, () => {
    assert.equal(publicPageDestination("/operator"), "/");
    assert.equal(publicPageDestination("/table-mode"), null);
    assert.equal(publicPageDestination("/replay"), null);
  });
  withEnv({ OUR_TABLE_HOSTED: undefined, OUR_TABLE_OPEN: undefined, OUR_TABLE_PUBLIC_DEMO: undefined }, () => {
    assert.equal(publicPageDestination("/operator"), null); // the installation computer keeps it
  });
});
