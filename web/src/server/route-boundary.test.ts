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
    for (const route of ["/live", "/table-mode", "/operator", "/operator/"]) assert.equal(publicPageDestination(route), "/table");
    assert.equal(publicPageDestination("/table"), null);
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
