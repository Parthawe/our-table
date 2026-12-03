import test from "node:test";
import assert from "node:assert/strict";
import { settleSpeaker } from "./settle-speaker.ts";
import { SpeechCapture } from "./capture.ts";
import type { RecognitionLike } from "./browser-recognition.ts";
import { MockInput, mockServer, mockSocketFactory, tick } from "./mocks.test-helpers.ts";

class Recognizer implements RecognitionLike {
  continuous = false; interimResults = false; lang = "";
  onresult: RecognitionLike["onresult"] = null; onerror: RecognitionLike["onerror"] = null;
  onend: RecognitionLike["onend"] = null; onstart: RecognitionLike["onstart"] = null;
  start() { queueMicrotask(() => this.onstart?.()); }
  stop() {} // Deliberately hold the browser's last words after the participant swipes.
  abort() {}
  final(text: string) { this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] }); }
}

test("delayed final words drain to A before B gets a turn, exactly once", async () => {
  const recognizers: Recognizer[] = [];
  const capture = new SpeechCapture({ openInput: async () => new MockInput(null), post: mockServer().post, socket: mockSocketFactory,
    recognition: () => { const r = new Recognizer(); recognizers.push(r); return r; } });
  capture.setEngine("browser");
  let owner = "A", consumed = 0;
  const memories: Record<string, string[]> = { A: [], B: [] };
  const consume = () => { const fresh = capture.getSnapshot().segments.slice(consumed); consumed += fresh.length; memories[owner].push(...fresh.map(s => s.text)); };
  try {
    await capture.startTurn("meal_a", "A");
    const handoff = settleSpeaker({ finish: () => capture.finishTurn(), isCurrent: () => true, consume, advance: () => { owner = "B"; } });
    await tick(); assert.equal(owner, "A");
    recognizers[0].final("Fictional A's coconut fish"); recognizers[0].onend?.();
    await handoff;
    assert.deepEqual(memories, { A: ["Fictional A's coconut fish"], B: [] });
    await capture.startTurn("meal_a", "B");
    recognizers[1].final("Fictional B's vegetable noodles"); consume(); consume();
    assert.deepEqual(memories, { A: ["Fictional A's coconut fish"], B: ["Fictional B's vegetable noodles"] });
    recognizers[1].onend?.();
  } finally { await capture.stopAll(); }
});

test("reset during drain never advances or consumes into the next encounter", async () => {
  let resolve!: () => void; const finishing = new Promise<void>(r => { resolve = r; });
  let current = true, advanced = 0, consumed = 0;
  const job = settleSpeaker({ finish: () => finishing, isCurrent: () => current, consume: () => consumed++, advance: () => advanced++ });
  current = false; resolve(); await job;
  assert.equal(consumed, 0); assert.equal(advanced, 0);
});

test("a failed drain cannot advance the turn", async () => {
  let advanced = false;
  await assert.rejects(settleSpeaker({ finish: async () => { throw Error("offline failure"); }, isCurrent: () => true, consume: () => {}, advance: () => { advanced = true; } }));
  assert.equal(advanced, false);
});
