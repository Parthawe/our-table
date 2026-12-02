import type { IncomingMessage, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";

// The installation server (web/server.mjs) listens on every interface so phones on the same Wi-Fi
// can open a keepsake. This gate decides on the socket's remote address, which a client can't forge,
// unlike the Host or X-Forwarded-For headers. The table computer itself gets everything; any other
// device gets only the keepsake page, its image, and the two files that page loads.
// Plain TypeScript with no Next imports: server.mjs loads it with Node's type stripping.

export function isLoopback(address: string | undefined) {
  if (!address) return false;
  const v4 = address.startsWith("::ffff:") ? address.slice(7) : address;
  return address === "::1" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(v4);
}

const KEEPSAKE_PATHS = [/^\/k\/[0-9a-f]{32}$/, /^\/k\/[0-9a-f]{32}\/image$/, /^\/k\/font$/, /^\/table\/ot_background\.webp$/, /^\/table\/ot_shared_name-line\.webp$/];

// The raw request target, before Next parses it. Only origin-form paths ("/k/...") are considered,
// and only the exact characters above, so encoded or absolute-form targets fall through to a refusal.
export function openToNetwork(method: string | undefined, target: string | undefined) {
  if (method !== "GET" && method !== "HEAD") return false;
  if (!target?.startsWith("/")) return false;
  const pathname = target.split("?")[0];
  return KEEPSAKE_PATHS.some((pattern) => pattern.test(pathname));
}

export function allowed(request: Pick<IncomingMessage, "method" | "url" | "socket">) {
  return isLoopback(request.socket.remoteAddress) || openToNetwork(request.method, request.url);
}

const REFUSAL = "This address only serves keepsake links. On the table computer, open http://127.0.0.1:3100/table-mode.\n";

type Handler = (request: IncomingMessage, response: ServerResponse) => unknown;
type UpgradeHandler = (request: IncomingMessage, socket: Duplex, head: Buffer) => unknown;

export function gate(next: Handler): Handler {
  return (request, response) => {
    if (allowed(request)) return next(request, response);
    response.writeHead(403, { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" });
    response.end(REFUSAL);
  };
}

// WebSocket upgrades (only the development server's reload channel uses them) are loopback-only.
export function gateUpgrade(next: UpgradeHandler): UpgradeHandler {
  return (request, socket, head) => {
    if (isLoopback(request.socket.remoteAddress)) return next(request, socket, head);
    socket.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
  };
}
