import test from "node:test";
import assert from "node:assert/strict";
import {
  HOLD_MS, MAX_CAPTION_CHARS, addLine, anyAllowed, bothChose, captionLabel, captionWords, due, estimateMs, evenWord, gather, listenLang, pieces,
  startBatch, startCaptions, startSeats, wordAt,
} from "./captions.ts";

test("the label names the speaker when it is known (the replay), otherwise the language pair alone", () => {
  assert.equal(captionLabel("mr", "en", "Parth"), "Parth · मराठी → English");
  assert.equal(captionLabel("en", "mr"), "English → मराठी");
});

test("spoken captions: word boundaries map to words, and even timing runs across them and stops", () => {
  const words = captionWords("Vegetable Maggi.  My mom");
  assert.deepEqual(words.map((word) => word.text), ["Vegetable", "Maggi.", "My", "mom"]);
  assert.equal(wordAt(words, 0), 0);
  assert.equal(wordAt(words, 10), 1);
  assert.equal(wordAt(words, 18), 2);
  assert.equal(wordAt(words, 22), 3);
  assert.equal(captionWords("माझ्या बाबांचा तळलेला मासा").length, 4);
  const total = estimateMs(4, "en");
  assert.ok(estimateMs(4, "mr") > total);
  assert.equal(evenWord(4, 0, total), 0);
  assert.equal(evenWord(4, total * 0.6, total), 2);
  assert.equal(evenWord(4, total - 1, total), 3);
  assert.equal(evenWord(4, total, total), -1); // no highlight once the voice is done
  assert.equal(evenWord(0, 0, total), -1);
});

test("a line shows on the listener's card, the last two in the order they were said", () => {
  let captions = startCaptions();
  captions = addLine(captions, { id: 2, speaker: "A", from: "en", to: "mr", text: "two" });
  captions = addLine(captions, { id: 1, speaker: "A", from: "en", to: "mr", text: "one" }); // a slower translation
  assert.deepEqual(captions.B.map((line) => line.text), ["one", "two"]);
  assert.deepEqual(captions.A, []);
  captions = addLine(captions, { id: 3, speaker: "A", from: "en", to: "mr", text: "three" });
  assert.deepEqual(captions.B.map((line) => line.text), ["two", "three"]);
  captions = addLine(captions, { id: 4, speaker: "B", from: "mr", to: "en", text: "back" });
  assert.deepEqual(captions.A.map((line) => line.text), ["back"]);
  // A line from the next question replaces the earlier question's lines on that card.
  captions = addLine({ ...captions, A: captions.A.map((line) => ({ ...line, topic: "q2" })) }, { id: 5, speaker: "B", from: "mr", to: "en", text: "later", topic: "q3" });
  assert.deepEqual(captions.A.map((line) => line.text), ["later"]);
});

test("the label names both languages in their own words, or one when they match", () => {
  assert.equal(captionLabel("en", "mr"), "English → मराठी");
  assert.equal(captionLabel("mr", "en"), "मराठी → English");
  assert.equal(captionLabel("es", "es"), "Español");
});

test("short phrases wait for the next one, so a sentence is one call", () => {
  let step = gather(startBatch(), "A", "My dad", 0);
  assert.deepEqual(step.send, []);
  step = gather(step.batch, "A", "fried fish", 500);
  assert.deepEqual(step.send, []);
  step = gather(step.batch, "A", "on Sundays", 900);
  assert.deepEqual(step.send, [{ speaker: "A", text: "My dad fried fish on Sundays" }]);
  assert.equal(step.batch.text, "");
  // A full sentence goes at once.
  assert.deepEqual(gather(startBatch(), "B", "Did he make it up?", 0).send, [{ speaker: "B", text: "Did he make it up?" }]);
});

test("a waiting phrase goes when the speaker changes or after a pause", () => {
  let step = gather(startBatch(), "A", "Yes", 0);
  const changed = gather(step.batch, "B", "Vegetable Maggi with peas and carrots", 300);
  assert.deepEqual(changed.send, [{ speaker: "A", text: "Yes" }, { speaker: "B", text: "Vegetable Maggi with peas and carrots" }]);
  step = gather(startBatch(), "A", "on Sundays", 1000);
  assert.deepEqual(due(step.batch, 1000 + HOLD_MS - 1).send, []);
  assert.deepEqual(due(step.batch, 1000 + HOLD_MS).send, [{ speaker: "A", text: "on Sundays" }]);
});

test("long speech is cut at spaces into pieces the server accepts", () => {
  const long = "word ".repeat(200).trim();
  const parts = pieces(long);
  assert.ok(parts.length >= 3);
  assert.ok(parts.every((part) => part.length <= MAX_CAPTION_CHARS && !part.startsWith(" ") && !part.endsWith(" ")));
  assert.equal(parts.join(" "), long);
  assert.ok(gather(startBatch(), "A", long, 0).send.every((item) => item.text.length <= MAX_CAPTION_CHARS));
});

test("the table starts once both have chosen; the recognizer hears only someone who allowed it", () => {
  const seats = startSeats();
  assert.equal(bothChose(seats), false);
  const chosen = { A: { lang: "en" as const, mic: "allow" as const }, B: { lang: "mr" as const, mic: "skip" as const } };
  assert.equal(bothChose(chosen), true);
  assert.equal(anyAllowed(chosen), true);
  assert.equal(listenLang(chosen, "A"), "en-US");
  assert.equal(listenLang(chosen, "B"), null);
  assert.equal(listenLang({ ...chosen, B: { lang: "mr", mic: "allow" } }, "B"), "mr-IN");
});
