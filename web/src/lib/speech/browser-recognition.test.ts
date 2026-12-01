import test from "node:test";
import assert from "node:assert/strict";
import { BrowserTurnStream, type RecognitionLike } from "./browser-recognition.ts";
import { SpeechCapture, BROWSER_TURN_SECONDS } from "./capture.ts";
import { MockInput, mockServer, mockSocketFactory, tick } from "./mocks.test-helpers.ts";

// Offline: a fake Web Speech recognizer stands in for the browser's.
class FakeRecognition implements RecognitionLike {
  static all: FakeRecognition[] = [];
  continuous = false; interimResults = false; lang = "";
  starts = 0; stopped = false; aborted = false;
  onresult: RecognitionLike["onresult"] = null;
  onerror: RecognitionLike["onerror"] = null;
  onend: RecognitionLike["onend"] = null;
  onstart: RecognitionLike["onstart"] = null;
  constructor() { FakeRecognition.all.push(this); }
  start() { this.starts += 1; queueMicrotask(() => this.onstart?.()); }
  stop() { this.stopped = true; queueMicrotask(() => this.onend?.()); }
  abort() { this.aborted = true; }
  hear(text: string, isFinal: boolean) {
    const result = Object.assign([{ transcript: text }], { isFinal });
    this.onresult?.({ resultIndex: 0, results: [result] });
  }
}
const create = () => new FakeRecognition();

test("reset rejects browser finals and completion from the previous pair's draining turn", async () => {
  FakeRecognition.all = [];
  const capture = new SpeechCapture({ openInput: async (id) => new MockInput(id), post: mockServer().post,
    socket: mockSocketFactory, recognition: create });
  capture.setEngine("browser");
  await capture.startTurn("meal_a", "A");
  const previous = FakeRecognition.all[0];
  previous.stop = () => { previous.stopped = true; }; // Hold Chrome's final result until after reset.
  const finished = capture.finishTurn();
  await tick();
  await capture.reset();
  await capture.startTurn("meal_a", "A");
  try {
    FakeRecognition.all[1].hear("Fictional new pair's meal.", true);
    previous.hear("Late fictional previous pair's meal.", true);
    previous.onend?.();
    assert.equal(await finished, "");
    assert.equal(previous.aborted, true);
    assert.equal(capture.getSnapshot().state, "recording");
    assert.equal(capture.getSnapshot().segments.map((item) => item.text).join(" "), "Fictional new pair's meal.");
  } finally { previous.onend?.(); await capture.stopAll(); }
});

test("browser recognition streams interim words, then finals with increasing seq", async () => {
  FakeRecognition.all = [];
  const finals: { seq: number; text: string }[] = [];
  let interim = "";
  const stream = new BrowserTurnStream({ create, lang: "en-US", firstSeq: 4, onInterim: (t) => { interim = t; }, onFinal: (s) => finals.push(s), onDrop: () => assert.fail("no drop") });
  await stream.open();
  const rec = FakeRecognition.all[0];
  assert.equal(rec.continuous, true);
  assert.equal(rec.interimResults, true);
  rec.hear("my father fried", false);
  assert.equal(interim, "my father fried");
  rec.hear("My father fried fish on Sundays.", true);
  assert.deepEqual(finals, [{ seq: 4, text: "My father fried fish on Sundays." }]);
  assert.deepEqual(await stream.finish(), { drained: true });
  assert.equal(rec.stopped, true);
});

test("a pause that ends Chrome's session restarts it until the turn is finished; a refused microphone drops", async () => {
  FakeRecognition.all = [];
  const drops: string[] = [];
  const stream = new BrowserTurnStream({ create, lang: "en-US", onInterim: () => {}, onFinal: () => {}, onDrop: (r) => drops.push(r) });
  await stream.open();
  const rec = FakeRecognition.all[0];
  rec.onerror?.({ error: "no-speech" });
  rec.onend?.();
  assert.equal(rec.starts, 2);
  assert.deepEqual(drops, []);
  rec.onerror?.({ error: "not-allowed" });
  assert.equal(drops.length, 1);
  assert.match(drops[0], /allow/);
});

test("a browser without speech recognition fails to open", async () => {
  const stream = new BrowserTurnStream({ create: () => null, lang: "en-US", onInterim: () => {}, onFinal: () => {}, onDrop: () => {} });
  await assert.rejects(stream.open(), /no speech recognition/);
});

test("the browser engine never asks the server for a Deepgram token and returns the heard words on Done", async () => {
  FakeRecognition.all = [];
  const server = mockServer();
  const capture = new SpeechCapture({ openInput: async (id) => new MockInput(id, 2), post: server.post, socket: mockSocketFactory, recognition: create });
  capture.setEngine("browser");
  await capture.startTurn("meal_a", "A");
  await tick();
  assert.equal(capture.getSnapshot().state, "recording");
  FakeRecognition.all[0].hear("Fish in coconut sauce.", true);
  assert.equal(await capture.finishTurn(), "Fish in coconut sauce.");
  assert.deepEqual(server.calls, []);
  assert.ok(BROWSER_TURN_SECONDS >= 60);
  await capture.stopAll();
});

test("a recognizer that never starts gives up after the start timeout, so the turn can fall back to typing", async () => {
  class SilentRecognition extends FakeRecognition { start() { this.starts += 1; } }
  let made: SilentRecognition | null = null;
  const stream = new BrowserTurnStream({ create: () => (made = new SilentRecognition()), lang: "en-US", startTimeoutMs: 20,
    onInterim: () => {}, onFinal: () => {}, onDrop: () => assert.fail("no drop") });
  await assert.rejects(stream.open(), /didn't start/);
  assert.equal(made!.aborted, true);
  made!.onend?.();
  assert.equal(made!.starts, 1, "a late end doesn't restart it");
});
