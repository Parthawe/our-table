import test from "node:test";
import assert from "node:assert/strict";
import { channelFor, meterFill, rmsDbfs, seatLevels } from "./channels.ts";
import { TurnStream, listenUrl } from "./turn-stream.ts";
import { SpeechCapture, captureCommand, turnText } from "./capture.ts";
import { MockInput, MockSocket, mockServer, mockSocketFactory, tick } from "./mocks.test-helpers.ts";

// Offline tests only: Deepgram's WebSocket, the microphone and the local server are all mocked.

function setup(options: { refuseToken?: string; channels?: number; openError?: Error } = {}) {
  MockSocket.all = [];
  MockInput.opened = [];
  const server = mockServer(options);
  const opens: (string | null)[] = [];
  const capture = new SpeechCapture({
    openInput: async (deviceId) => {
      opens.push(deviceId);
      if (options.openError) throw options.openError;
      return new MockInput(deviceId, options.channels ?? 2);
    },
    post: server.post,
    socket: mockSocketFactory,
  });
  return { capture, server, opens };
}

// Drives startTurn until the mock socket exists, then accepts it.
async function startAndAccept(capture: SpeechCapture, turn: "meal_a" | "meal_b" | "listening_a" | "listening_b", seat: "A" | "B") {
  const before = MockSocket.all.length;
  const started = capture.startTurn(turn, seat);
  for (let i = 0; i < 20 && MockSocket.all.length === before; i += 1) await tick();
  const socket = MockSocket.all.at(-1)!;
  socket.accept();
  await started;
  return socket;
}

// Finishes a turn; Deepgram answers CloseStream with late finals, Metadata, then closes.
async function finishWith(capture: SpeechCapture, socket: MockSocket, lateFinals: string[]) {
  const finished = capture.finishTurn();
  for (let i = 0; i < 20 && !socket.controls().includes("CloseStream"); i += 1) await tick();
  lateFinals.forEach((text) => socket.result(text, true));
  socket.metadataAndClose();
  return finished;
}

test("reset cancels a draining turn before the next pair starts", async () => {
  const { capture, server } = setup();
  const previous = await startAndAccept(capture, "meal_a", "A");
  previous.result("Fictional first pair's memory.", true);
  const staleMessage = previous.onmessage;
  const finished = capture.finishTurn();
  for (let i = 0; i < 20 && !previous.controls().includes("CloseStream"); i += 1) await tick();
  await capture.reset();
  const current = await startAndAccept(capture, "meal_a", "A");
  try {
    assert.equal(previous.closedByClient, true, "the draining socket is aborted");
    current.result("Fictional second pair's memory.", true);
    // A callback already queued before abort must also be ignored.
    staleMessage?.({ data: JSON.stringify({ type: "Results", is_final: true,
      channel: { alternatives: [{ transcript: "Late words from the first pair." }] } }) });
    assert.equal(await finished, "", "the cancelled caller cannot obtain the new pair's words");
    assert.equal(turnText(capture.getSnapshot()), "Fictional second pair's memory.");
    assert.equal(capture.getSnapshot().state, "recording", "old completion cannot stop the new turn");
    assert.equal(server.calls.filter((call) => call.url.endsWith("/settle")).length, 1);
    assert.equal(server.calls.find((call) => call.url.endsWith("/settle"))?.body.reservation, "res-1");
  } finally { await capture.stopAll(); }
  assert.deepEqual(server.calls.filter((call) => call.url.endsWith("/settle")).map((call) => call.body.reservation), ["res-1", "res-2"]);
});

test("seats map to receiver channels, with swap, and a mono input carries both seats", () => {
  assert.equal(channelFor("A", 2, false), 0); // left seat: channel 1
  assert.equal(channelFor("B", 2, false), 1); // right seat: channel 2
  assert.equal(channelFor("A", 2, true), 1);
  assert.equal(channelFor("B", 2, true), 0);
  assert.equal(channelFor("A", 1, false), 0);
  assert.equal(channelFor("B", 1, true), 0);
  assert.deepEqual(seatLevels([-10, -30], false), [-10, -30]);
  assert.deepEqual(seatLevels([-10, -30], true), [-30, -10]);
  assert.equal(Math.round(rmsDbfs([0.5, -0.5, 0.5, -0.5])), -6);
  assert.equal(meterFill(-Infinity), 0);
  assert.equal(meterFill(0), 1);
});

test("the stream asks for Nova-3 multilingual, one channel, interim results and the model-improvement opt-out", () => {
  const url = new URL(listenUrl(48000));
  assert.equal(url.origin + url.pathname, "wss://api.deepgram.com/v1/listen");
  const params = Object.fromEntries(url.searchParams);
  assert.deepEqual(params, {
    model: "nova-3", language: "multi", encoding: "linear16", sample_rate: "48000", channels: "1",
    interim_results: "true", smart_format: "true", endpointing: "100", mip_opt_out: "true",
  });
});

test("the browser authenticates with the temporary token, falling back from bearer to token", async () => {
  MockSocket.all = [];
  const stream = new TurnStream({ url: "wss://example.test", token: "temp-1", sampleRate: 16000, socket: mockSocketFactory, onInterim() {}, onFinal() {}, onDrop() {} });
  const opening = stream.open();
  MockSocket.all[0].reject(1008);
  await tick();
  MockSocket.all[1].accept();
  await opening;
  assert.deepEqual(MockSocket.all.map((socket) => socket.protocols), [["bearer", "temp-1"], ["token", "temp-1"]]);
  stream.abort();
});

test("the warm-up never opens the microphone; the first turn does, and only the active seat's channel is sent", async () => {
  const { capture, server, opens } = setup();
  assert.equal(opens.length, 0);
  assert.equal(capture.getSnapshot().state, "off");

  const socketA = await startAndAccept(capture, "meal_a", "A");
  const input = MockInput.opened[0];
  assert.equal(capture.getSnapshot().state, "recording");
  assert.equal(input.channel, 0, "left seat on channel 1");
  assert.equal(server.calls[0].url, "/api/live/speech/token");
  assert.deepEqual(server.calls[0].body, { turn: "meal_a" });
  input.speak(1);
  assert.equal(socketA.audioBytes(), 16000 * 2);
  await finishWith(capture, socketA, []);
  assert.equal(input.channel, null, "nothing is sent between turns");

  capture.setSwapped(true);
  const socketB = await startAndAccept(capture, "meal_b", "B");
  assert.equal(MockInput.opened.length, 1, "the same microphone stays open between turns");
  assert.equal(input.channel, 0, "swapped: the right seat is on channel 1");
  input.speak(0.5);
  assert.equal(socketB.audioBytes(), 16000);
  assert.equal(socketA.audioBytes(), 16000 * 2, "the earlier turn's stream gets nothing more");
  await capture.stopAll();
});

test("Done drains finals that arrive after Finalize and CloseStream, and settles the reservation", async () => {
  const { capture, server } = setup();
  const socket = await startAndAccept(capture, "meal_a", "A");
  const input = MockInput.opened[0];
  input.speak(2);
  socket.result("my grandmother's", false);
  assert.equal(capture.getSnapshot().interim, "my grandmother's");
  socket.result("My grandmother's dal", true);
  assert.equal(capture.getSnapshot().interim, "");
  const text = await finishWith(capture, socket, ["with too much ghee."]);
  assert.deepEqual(socket.controls(), ["Finalize", "CloseStream"]);
  assert.equal(text, "My grandmother's dal with too much ghee.");
  assert.deepEqual(capture.getSnapshot().segments.map((segment) => segment.seq), [1, 2]);
  const settle = server.calls.find((call) => call.url === "/api/live/speech/settle");
  assert.deepEqual(settle?.body, { reservation: "res-1", seconds: 2 });
  await capture.stopAll();
});

test("Done still returns the turn when Deepgram never closes, and says words may be missing", async () => {
  MockSocket.all = [];
  const finals: string[] = [];
  const stream = new TurnStream({ url: "wss://example.test", token: "t", sampleRate: 16000, socket: mockSocketFactory, onInterim() {}, onFinal: (s) => finals.push(s.text), onDrop() {} });
  const opening = stream.open();
  MockSocket.all[0].accept();
  await opening;
  MockSocket.all[0].result("hello there", true);
  const { drained } = await stream.finish(20);
  assert.equal(drained, false);
  assert.equal(MockSocket.all[0].closedByClient, true);
  assert.deepEqual(finals, ["hello there"]);
});

test("a correction replaces the misheard words it covers; later words still follow it", async () => {
  const { capture } = setup();
  const socket = await startAndAccept(capture, "meal_a", "A");
  socket.result("We ate", true);
  socket.result("pumpkin hello", true);
  capture.beginCorrection();
  capture.setCorrection("We ate pumpkin halwa");
  socket.result("every winter.", true);
  assert.equal(turnText(capture.getSnapshot()), "We ate pumpkin halwa every winter.");
  const text = await finishWith(capture, socket, []);
  assert.equal(text, "We ate pumpkin halwa every winter.");
  await capture.stopAll();
});

test("an exhausted speech allowance blocks the stream and reports a budget failure", async () => {
  const { capture } = setup({ refuseToken: "The speech allowance is used up, so recording didn't start." });
  await capture.startTurn("meal_a", "A");
  await tick();
  const snap = capture.getSnapshot();
  assert.equal(snap.failure?.kind, "budget");
  assert.equal(MockSocket.all.length, 0, "no stream opened");
  assert.equal(MockInput.opened[0].stopped, true, "microphone released");
});

test("a refused microphone shows Microphone unavailable and never falls back to another device", async () => {
  const denied = Object.assign(new Error("denied"), { name: "NotAllowedError" });
  const { capture, opens } = setup({ openError: denied });
  capture.setDevice("receiver-1");
  await capture.startTurn("meal_a", "A");
  const snap = capture.getSnapshot();
  assert.equal(snap.state, "unavailable");
  assert.equal(snap.failure?.kind, "microphone");
  assert.deepEqual(opens, ["receiver-1"]);
});

test("a dropped connection shows Recording interrupted, keeps what was heard, and stops the microphone", async () => {
  const { capture } = setup();
  const socket = await startAndAccept(capture, "meal_a", "A");
  socket.result("Sunday rasam", true);
  socket.readyState = 3;
  socket.onclose?.({ code: 1011 });
  await tick();
  const snap = capture.getSnapshot();
  assert.equal(snap.state, "interrupted");
  assert.equal(snap.failure?.kind, "speech");
  assert.equal(turnText(snap), "Sunday rasam");
  assert.equal(MockInput.opened[0].stopped, true);
});

test("an unplugged receiver mid-turn shows Recording interrupted and closes the stream", async () => {
  const { capture } = setup();
  const socket = await startAndAccept(capture, "listening_a", "A");
  MockInput.opened[0].unplug();
  await tick();
  assert.equal(capture.getSnapshot().state, "interrupted");
  assert.equal(socket.closedByClient, true);
});

for (const exit of ["after listening B", "End encounter", "Next pair", "unmount"]) {
  test(`stopAll on ${exit} stops every track and the stream, and settles the reservation`, async () => {
    const { capture, server } = setup();
    const socket = await startAndAccept(capture, "listening_b", "B");
    MockInput.opened[0].speak(1);
    if (exit === "after listening B") await finishWith(capture, socket, ["the cardamom"]);
    await capture.stopAll();
    assert.equal(MockInput.opened[0].stopped, true);
    assert.ok(socket.closedByClient || socket.readyState === 3);
    assert.equal(capture.getSnapshot().state, "off");
    assert.equal(capture.active, false);
    assert.equal(server.calls.filter((call) => call.url.endsWith("/settle")).length, 1);
    MockInput.opened[0].speak(1);
    assert.equal(socket.audioBytes(), 32000, "no audio after stopping");
  });
}

test("stopping while the microphone or token is still pending leaves nothing running", async () => {
  const { capture, server } = setup();
  const started = capture.startTurn("meal_a", "A");
  await capture.stopAll(); // e.g. End pressed during "Starting microphone…"
  await started;
  await tick();
  assert.equal(MockSocket.all.length, 0, "no stream opened after stopping");
  assert.ok(MockInput.opened.every((input) => input.stopped), "a late microphone is released");
  const tokens = server.calls.filter((call) => call.url.endsWith("/token")).length;
  const settles = server.calls.filter((call) => call.url.endsWith("/settle")).length;
  assert.equal(settles, tokens, "any reservation made is settled");
});

test("stopping while the socket is connecting closes it once it opens", async () => {
  const { capture } = setup();
  const started = capture.startTurn("meal_a", "A");
  for (let i = 0; i < 20 && !MockSocket.all.length; i += 1) await tick();
  await capture.stopAll();
  MockSocket.all[0].accept();
  await started;
  assert.equal(MockSocket.all[0].closedByClient, true);
  assert.equal(capture.getSnapshot().state, "off");
});

test("only the four recorded turns capture; every exit stage stops capture", () => {
  for (const stage of ["meal_a", "meal_b", "listening_a", "listening_b"]) {
    assert.equal(captureCommand(stage, true), "start");
    assert.equal(captureCommand(stage, false), "keep", "typed mode never starts capture");
  }
  // warmup is also where Next pair, Start over and the idle return land.
  for (const stage of ["warmup", "waiting", "reveal", "naming", "complete", "finished", "incomplete", "ended"]) {
    assert.equal(captureCommand(stage, true), "stop", stage);
    assert.equal(captureCommand(stage, false), "stop", stage);
  }
  assert.equal(captureCommand("notice", true), "keep", "the operator's level check may stay open before Begin");
});
