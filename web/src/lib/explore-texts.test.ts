import test from "node:test";
import assert from "node:assert/strict";
import { REPLAY_DRAFTS, REPLAY_EXPLORE_SYMBOLS, inLang, translationJobs } from "./explore-texts.ts";
import momaSnapshot from "../fixtures/public/moma-snapshot.json" with { type: "json" };

test("each text is translated once into each seat's language it isn't already in", () => {
  const jobs = translationJobs([
    { key: "said-in-marathi", text: "मॅगी", from: "mr" },
    { key: "known", text: "Peas", from: "en", known: { mr: "मटार" } },
    { key: "empty", text: "  ", from: "en" },
    { key: "english", text: "Crisp fish", from: "en" },
  ], { A: "mr", B: "en" });
  assert.deepEqual(jobs.map((job) => `${job.key}>${job.to}`), ["said-in-marathi>en", "english>mr"]);
  assert.deepEqual(translationJobs([{ key: "x", text: "Hi", from: "en" }], { A: "en", B: "en" }), [], "one language, no calls");
});

test("a card shows the seat's language when it is known, else the words as said", () => {
  const item = { key: "line", text: "Every time.", from: "en" as const };
  assert.equal(inLang(item, "en", {}), "Every time.");
  assert.equal(inLang(item, "mr", {}), "Every time.");
  assert.equal(inLang(item, "mr", { line: { mr: "दर वेळी." } }), "दर वेळी.");
  assert.equal(inLang({ ...item, known: { mr: "प्रत्येक वेळी." } }, "mr", { line: { mr: "दर वेळी." } }), "प्रत्येक वेळी.");
});

test("the replay carries both languages for every symbol, the rim and each stored work", () => {
  assert.equal(REPLAY_EXPLORE_SYMBOLS.length, 10);
  for (const symbol of REPLAY_EXPLORE_SYMBOLS) {
    assert.ok(symbol.word.mr && symbol.line.mr, symbol.art);
    assert.equal(symbol.seat, symbol.art.includes("_parth_") ? "A" : "B", "with the seat swap, Parth's symbols are Seat A's");
  }
  assert.ok(REPLAY_DRAFTS.kept?.A.mr && REPLAY_DRAFTS.kept?.B.mr);
  for (const work of momaSnapshot.works) {
    const links = REPLAY_DRAFTS.works?.[work.objectNumber];
    assert.ok(links?.linkA && links.linkB && links.why && links.mr, work.objectNumber);
    assert.ok(links.linkA.label.split(" ").length <= 9 && links.linkB.label.split(" ").length <= 9, "labels are at most 9 words");
    assert.ok(links.why.split(" ").length <= 24, "the why-line is at most 24 words");
  }
});

test("the replay's chosen works each carry both links, a short why in both languages, and a MoMA image", async () => {
  const { REPLAY_WORKS } = await import("./replay-works.ts");
  const { momaDisplayImage } = await import("./moma-media.ts");
  assert.equal(REPLAY_WORKS.length, 3);
  for (const work of REPLAY_WORKS) {
    const links = REPLAY_DRAFTS.works?.[work.objectNumber];
    assert.ok(links?.linkA && links.linkB && links.why && links.mr?.why && links.mr.labelA && links.mr.labelB, work.objectNumber);
    assert.ok(links.linkA.label.split(" ").length <= 9 && links.linkB.label.split(" ").length <= 9, `${work.objectNumber}: labels are at most 9 words`);
    assert.ok(links.why.split(" ").length <= 24, `${work.objectNumber}: the why-line is at most 24 words`);
    assert.ok(momaDisplayImage(work.thumbnail), `${work.objectNumber}: the frame accepts its image`);
    assert.match(work.url, /^https:\/\/www\.moma\.org\/collection\/works\/\d+$/);
  }
});
