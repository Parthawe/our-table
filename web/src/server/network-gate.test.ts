import test from "node:test";
import assert from "node:assert/strict";
import { createServer, request as httpRequest } from "node:http";
import type { AddressInfo } from "node:net";
import { readdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allowed, gate, isLoopback, openToNetwork } from "./network-gate.ts";

// Every live route, read from the app directory so a new one can't be missed.
const liveDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "api", "live");
const liveRoutes = (readdirSync(liveDir, { recursive: true }) as string[])
  .filter((file) => path.basename(file) === "route.ts")
  .map((file) => `/api/live/${path.dirname(file).split(path.sep).join("/")}`);
assert.ok(liveRoutes.length >= 8 && liveRoutes.includes("/api/live/status"));
const code = "0123456789abcdef0123456789abcdef";

test("only loopback socket addresses count as the table computer", () => {
  for (const address of ["127.0.0.1", "::1", "::ffff:127.0.0.1", "127.0.0.2"]) assert.equal(isLoopback(address), true, address);
  for (const address of [undefined, "", "192.168.1.20", "::ffff:192.168.1.20", "10.0.0.5", "fe80::1", "0.0.0.0", "::", "localhost", "127.0.0.1.example"]) {
    assert.equal(isLoopback(address), false, String(address));
  }
});

test("other devices may open only keepsake pages and the files those pages load", () => {
  for (const target of [`/k/${code}`, `/k/${code}/image`, "/k/font", "/table/ot_background.webp", "/table/ot_shared_name-line.webp", `/k/${code}?from=qr`]) {
    assert.equal(openToNetwork("GET", target), true, target);
    assert.equal(openToNetwork("HEAD", target), true, target);
  }
  for (const target of [
    ...liveRoutes, "/", "/table-mode", "/operator", "/replay", `/k/${code.slice(1)}`, `/k/${code.toUpperCase()}`, `/k/${code}/`,
    `/k/${code}/image/x`, `/k/%30${code.slice(1)}`, `//k/${code}`, `http://localhost:3100/k/${code}`, `/k/${code}/../../api/live/status`,
    "/textures/other.jpg", "/_next/static/chunks/main.js", "*", "",
  ]) assert.equal(openToNetwork("GET", target), false, target);
  assert.equal(openToNetwork("POST", `/k/${code}`), false);
  assert.equal(openToNetwork("DELETE", `/k/${code}/image`), false);
  assert.equal(openToNetwork(undefined, `/k/${code}`), false);
});

test("the Host header plays no part in the decision", () => {
  const lan = { remoteAddress: "192.168.1.20" } as never;
  for (const route of liveRoutes) {
    for (const method of ["GET", "POST", "DELETE"]) assert.equal(allowed({ method, url: route, socket: lan }), false, `${method} ${route}`);
  }
  assert.equal(allowed({ method: "GET", url: `/k/${code}`, socket: lan }), true);
  assert.equal(allowed({ method: "POST", url: "/api/live/compose", socket: { remoteAddress: "::ffff:127.0.0.1" } as never }), true);
});

// A real server on a free port, bound to every interface the way `npm run table` binds it.
// The app behind the gate is a stub that records what reached it.
const lanAddress = Object.values(networkInterfaces()).flat().find((item) => item && item.family === "IPv4" && !item.internal)?.address;

function call(host: string, port: number, method: string, pathname: string, headers: Record<string, string> = {}) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const req = httpRequest({ host, port, method, path: pathname, headers }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on("error", reject);
    req.end(method === "POST" ? "{}" : undefined);
  });
}

test("a running server refuses live routes from the network even with Host: localhost, and serves keepsakes", { skip: lanAddress ? false : "no non-internal IPv4 address on this machine" }, async () => {
  const reached: string[] = [];
  const server = createServer(gate((request, response) => { reached.push(`${request.method} ${request.url}`); response.end("app"); }));
  await new Promise<void>((resolve) => server.listen(0, "0.0.0.0", resolve));
  const { port } = server.address() as AddressInfo;
  try {
    for (const route of liveRoutes) {
      for (const method of ["GET", "POST", "DELETE"]) {
        for (const host of [`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`]) {
          const response = await call(lanAddress!, port, method, route, { host, "content-type": "application/json", "x-forwarded-for": "127.0.0.1" });
          assert.equal(response.status, 403, `${method} ${route} with Host ${host}`);
        }
      }
    }
    assert.deepEqual(reached, [], "no refused request reached the app");

    assert.equal((await call(lanAddress!, port, "GET", "/operator", { host: `localhost:${port}` })).status, 403);
    assert.equal((await call(lanAddress!, port, "GET", `/k/${code}`)).status, 200);
    assert.equal((await call(lanAddress!, port, "GET", `/k/${code}/image`)).status, 200);
    assert.equal((await call(lanAddress!, port, "GET", "/k/font")).status, 200);

    // The table computer itself still reaches every route.
    assert.equal((await call("127.0.0.1", port, "GET", "/api/live/status")).status, 200);
    assert.deepEqual(reached, [`GET /k/${code}`, `GET /k/${code}/image`, "GET /k/font", "GET /api/live/status"]);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
