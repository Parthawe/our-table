// The installation server: `npm run table` (production build) or `npm run table:dev`.
// It listens on every interface on port 3100 so phones on the same Wi-Fi can open keepsake links,
// and answers any other device with 403 unless the path is a keepsake. The decision rests on the
// socket's remote address, not on headers. See src/server/network-gate.ts.
// Run with Node's type stripping (the npm scripts pass the flag) so the gate stays one tested file.
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import next from "next";
import { gate, gateUpgrade } from "./src/server/network-gate.ts";

const dev = process.argv.includes("--dev");
// OUR_TABLE_PORT is for running a second copy beside the table (for example, to test this server).
const port = Number(process.env.OUR_TABLE_PORT) || 3100;
const dir = path.dirname(fileURLToPath(import.meta.url));

const app = next({ dev, dir, hostname: "0.0.0.0", port });
await app.prepare();

const server = createServer(gate(app.getRequestHandler()));
server.on("upgrade", gateUpgrade(app.getUpgradeHandler()));
server.listen(port, "0.0.0.0", () => {
  console.log(`Our Table (${dev ? "development" : "production build"}) on http://127.0.0.1:${port}/table-mode`);
  console.log("Other devices on this network can open keepsake links (/k/...) only.");
});
