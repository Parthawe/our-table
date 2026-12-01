import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { GET, POST, DELETE } from "../app/api/live/plates/route.ts";
import { publicPageDestination } from "./public-mode.ts";

test("public mode denies every saved-plate operation before reading the local store", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-boundary-"));
  const file = path.join(dir, "plates.json");
  const previousFlag = process.env.OUR_TABLE_PUBLIC_DEMO;
  const previousFile = process.env.OUR_TABLE_PLATES_FILE;
  try {
    process.env.OUR_TABLE_PUBLIC_DEMO = "1";
    process.env.OUR_TABLE_PLATES_FILE = file;
    writeFileSync(file, "private malformed store must never be read or exposed");
    for (const [method, handler] of [["GET", GET], ["POST", POST], ["DELETE", DELETE]] as const) {
      const response = await handler(new Request("https://preview.example/api/live/plates", { method }));
      assert.equal(response.status, 403);
      assert.equal(response.headers.get("cache-control"), "no-store");
      assert.doesNotMatch(await response.text(), /malformed store/);
    }
    for (const route of ["/table-mode", "/operator", "/operator/"]) assert.equal(publicPageDestination(route), "/");
    assert.equal(publicPageDestination("/replay"), null);
    assert.equal(readFileSync(file, "utf8"), "private malformed store must never be read or exposed");
  } finally {
    if (previousFlag === undefined) delete process.env.OUR_TABLE_PUBLIC_DEMO; else process.env.OUR_TABLE_PUBLIC_DEMO = previousFlag;
    if (previousFile === undefined) delete process.env.OUR_TABLE_PLATES_FILE; else process.env.OUR_TABLE_PLATES_FILE = previousFile;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("local plate reads/writes reject foreign origins and hosted requests", async () => {
  const previous = process.env.OUR_TABLE_PUBLIC_DEMO;
  delete process.env.OUR_TABLE_PUBLIC_DEMO;
  try {
    for (const method of ["GET", "POST", "DELETE"] as const) {
      const handler = { GET, POST, DELETE }[method];
      for (const request of [
        new Request("https://preview.example/api/live/plates", { method }),
        new Request("http://127.0.0.1/api/live/plates", { method, headers: { origin: "https://foreign.example" } }),
      ]) assert.equal((await handler(request)).status, 403);
    }
  } finally {
    if (previous === undefined) delete process.env.OUR_TABLE_PUBLIC_DEMO; else process.env.OUR_TABLE_PUBLIC_DEMO = previous;
  }
});

test("speech token and settle routes reject hosted and cross-site requests before reserving budget", async () => {
  const { POST: token } = await import("../app/api/live/speech/token/route.ts");
  const { POST: settle } = await import("../app/api/live/speech/settle/route.ts");
  const previousKey = process.env.DEEPGRAM_API_KEY;
  process.env.DEEPGRAM_API_KEY = "test-placeholder-never-sent";
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = (async () => { fetched += 1; throw new Error("no network in tests"); }) as typeof fetch;
  try {
    const body = JSON.stringify({ turn: "meal_a", reservation: "r", seconds: 1 });
    const headers = { "content-type": "application/json" };
    for (const handler of [token, settle]) {
      for (const request of [
        new Request("https://preview.example/api/live/speech/token", { method: "POST", headers, body }),
        new Request("http://127.0.0.1/api/live/speech/token", { method: "POST", headers: { ...headers, origin: "https://foreign.example" }, body }),
        new Request("http://127.0.0.1/api/live/speech/token", { method: "POST", headers: { ...headers, "sec-fetch-site": "cross-site" }, body }),
      ]) assert.equal((await handler(request)).status, 403);
    }
    assert.equal(fetched, 0);
  } finally {
    globalThis.fetch = realFetch;
    if (previousKey === undefined) delete process.env.DEEPGRAM_API_KEY; else process.env.DEEPGRAM_API_KEY = previousKey;
  }
});

test("hosted live mode needs the passcode, honours the forwarded https origin, and keeps no plates", async () => {
  const { GET: status } = await import("../app/api/live/status/route.ts");
  const keys = ["OUR_TABLE_HOSTED", "OUR_TABLE_PASSCODE", "OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_LEDGER_FILE", "OUR_TABLE_PLATES_FILE"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const dir = mkdtempSync(path.join(tmpdir(), "our-table-hosted-"));
  try {
    delete process.env.OUR_TABLE_PUBLIC_DEMO;
    process.env.OUR_TABLE_HOSTED = "1";
    process.env.OUR_TABLE_LEDGER_FILE = path.join(dir, "ledger.json");
    process.env.OUR_TABLE_PLATES_FILE = path.join(dir, "plates.json");
    writeFileSync(process.env.OUR_TABLE_PLATES_FILE, "private store must not be read on a host");
    const url = "http://our-table.onrender.com/api/live/status";
    const site = { "x-forwarded-proto": "https", origin: "https://our-table.onrender.com" };
    const auth = { authorization: `Basic ${Buffer.from("table:open-sesame").toString("base64")}` };

    delete process.env.OUR_TABLE_PASSCODE;
    assert.equal((await status(new Request(url, { headers: site }))).status, 503);

    process.env.OUR_TABLE_PASSCODE = "open-sesame";
    assert.equal((await status(new Request(url, { headers: site }))).status, 401);
    const ok = await status(new Request(url, { headers: { ...site, ...auth } }));
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).hosted, true);
    assert.equal((await status(new Request(url, { headers: { ...site, ...auth, origin: "https://elsewhere.example" } }))).status, 403);

    const plates = await GET(new Request("http://our-table.onrender.com/api/live/plates", { headers: { ...site, ...auth } }));
    assert.deepEqual(await plates.json(), { plates: [] });
    const save = await POST(new Request("http://our-table.onrender.com/api/live/plates", { method: "POST", headers: { ...site, ...auth, "content-type": "application/json" }, body: JSON.stringify({ agreement: "both_seats", plate: {} }) }));
    assert.equal(save.status, 403);
  } finally {
    for (const key of keys) { if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key]; }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a host header without a port matches its origin even when the app listens on another port", async () => {
  const { requireLocalRequest } = await import("./request-policy.ts");
  const previous = { hosted: process.env.OUR_TABLE_HOSTED, pass: process.env.OUR_TABLE_PASSCODE };
  try {
    process.env.OUR_TABLE_HOSTED = "1";
    process.env.OUR_TABLE_PASSCODE = "open-sesame";
    const request = new Request("http://localhost:10000/api/live/compose", { method: "POST", headers: {
      origin: "https://our-table.onrender.com", "x-forwarded-proto": "https",
      authorization: `Basic ${Buffer.from("t:open-sesame").toString("base64")}`,
    } });
    // Node's Request drops a Host header, so model Next's forwarded host on the headers object directly.
    const withHost = { url: request.url, headers: new Headers([...request.headers, ["host", "our-table.onrender.com"]]) } as unknown as Request;
    assert.doesNotThrow(() => requireLocalRequest(withHost));
  } finally {
    if (previous.hosted === undefined) delete process.env.OUR_TABLE_HOSTED; else process.env.OUR_TABLE_HOSTED = previous.hosted;
    if (previous.pass === undefined) delete process.env.OUR_TABLE_PASSCODE; else process.env.OUR_TABLE_PASSCODE = previous.pass;
  }
});

test("on the public demo, MoMA search needs the passcode and is off without one", async () => {
  const { POST: moma } = await import("../app/api/live/moma/route.ts");
  const keys = ["OUR_TABLE_PUBLIC_DEMO", "OUR_TABLE_PASSCODE", "MOMA_API_TOKEN", "OUR_TABLE_HOSTED"] as const;
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const realFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = (async () => { fetched += 1; throw new Error("no network in tests"); }) as typeof fetch;
  const body = JSON.stringify({ requestId: "moma-test-1", searches: [{ term: "bread", component_id: "a" }], components: [{ id: "a", label: "bread" }] });
  const request = (authorization?: string) => new Request("https://preview.example/api/live/moma", {
    method: "POST", body, headers: { "content-type": "application/json", ...(authorization ? { authorization } : {}) },
  });
  const basic = (secret: string) => `Basic ${btoa(`guest:${secret}`)}`;
  try {
    process.env.OUR_TABLE_PUBLIC_DEMO = "1";
    delete process.env.OUR_TABLE_HOSTED;
    delete process.env.MOMA_API_TOKEN;
    delete process.env.OUR_TABLE_PASSCODE;
    assert.equal((await moma(request())).status, 403);
    process.env.OUR_TABLE_PASSCODE = "test-passcode";
    assert.equal((await moma(request())).status, 401);
    assert.equal((await moma(request(basic("wrong")))).status, 401);
    // With the passcode the request reaches the route, which then stops at the missing token.
    const allowed = await moma(request(basic("test-passcode")));
    assert.equal(allowed.status, 503);
    assert.match((await allowed.json()).error, /MOMA_API_TOKEN/);
    assert.equal(fetched, 0);
  } finally {
    globalThis.fetch = realFetch;
    for (const key of keys) if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
  }
});
