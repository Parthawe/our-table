import test from "node:test";
import assert from "node:assert/strict";
import { SpeechCapture } from "./capture.ts";
import { MockInput, MockSocket, mockServer, mockSocketFactory, tick } from "./mocks.test-helpers.ts";

test("a grant adapter that never answers reaches the typed fallback within the startup deadline", async () => {
  const hold = setTimeout(() => undefined, 1000); // AbortSignal.timeout timers do not keep Node alive.
  const input = new MockInput(null);
  const capture = new SpeechCapture({ startTimeoutMs: 10, openInput: async () => input,
    post: () => new Promise(() => undefined), socket: mockSocketFactory });
  try {
    await capture.startTurn("meal_a", "A");
    await tick();
    assert.equal(capture.getSnapshot().failure?.kind, "speech");
    assert.match(capture.getSnapshot().failure?.message ?? "", /timed out/);
    assert.equal(input.stopped, true);
    assert.notEqual(capture.getSnapshot().state, "starting");
  } finally { clearTimeout(hold); await capture.stopAll(); }
});

test("reset aborts pending grant startup and accounts for a late adapter response without reviving capture", async () => {
  let respond: (ticket: { access_token: string; reservation: string; max_seconds: number }) => void = () => undefined;
  let signal: AbortSignal | undefined;
  const server = mockServer();
  const input = new MockInput(null);
  const capture = new SpeechCapture({ openInput: async () => input, socket: mockSocketFactory,
    post: async <T,>(url: string, body: unknown, options?: { signal?: AbortSignal }): Promise<T> => {
      if (!url.endsWith("/token")) return server.post<T>(url, body);
      signal = options?.signal;
      return new Promise((resolve) => { respond = (ticket) => resolve(ticket as T); });
    } });
  const started = capture.startTurn("meal_a", "A");
  await tick();
  await capture.reset();
  await started;
  assert.equal(signal?.aborted, true);
  respond({ access_token: "fictional-late-token", reservation: "res-late", max_seconds: 240 });
  await tick();
  assert.equal(input.stopped, true);
  assert.equal(capture.getSnapshot().state, "off");
  assert.equal(capture.getSnapshot().failure, null);
  assert.deepEqual(server.calls.map((call) => call.body.reservation), ["res-late"]);
});

test("a silent WebSocket handshake times out, closes its socket, settles and releases input", async () => {
  MockSocket.all = [];
  const input = new MockInput(null), server = mockServer();
  const capture = new SpeechCapture({ startTimeoutMs: 10, openInput: async () => input, post: server.post, socket: mockSocketFactory });
  await capture.startTurn("meal_a", "A");
  await tick();
  assert.equal(MockSocket.all.length, 1, "a timeout does not open a second auth attempt");
  assert.equal(MockSocket.all[0].closedByClient, true);
  assert.equal(input.stopped, true);
  assert.match(capture.getSnapshot().failure?.message ?? "", /didn't start in time/);
  assert.equal(server.calls.filter((call) => call.url.endsWith("/settle")).length, 1);
  await capture.stopAll();
});

test("reset closes and rejects a connecting socket, ignoring its queued open event", async () => {
  MockSocket.all = [];
  const input = new MockInput(null), server = mockServer();
  const capture = new SpeechCapture({ openInput: async () => input, post: server.post, socket: mockSocketFactory });
  const started = capture.startTurn("meal_a", "A");
  await tick();
  const socket = MockSocket.all[0], lateOpen = socket.onopen;
  await capture.reset();
  await started;
  lateOpen?.({});
  assert.equal(socket.closedByClient, true);
  assert.equal(MockSocket.all.length, 1);
  assert.equal(capture.getSnapshot().state, "off");
  assert.equal(capture.getSnapshot().failure, null);
  assert.equal(input.stopped, true);
});
