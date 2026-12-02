import test from "node:test";
import assert from "node:assert/strict";
import { CUE_FALLBACK, FALLBACK_MESSAGE, cleanListening, cleanPath, cleanWords } from "./table-words.ts";

const bike = "M10 70 Q25 50 40 70 Q25 90 10 70 L40 70 L55 45 L70 70 Q85 50 90 70";

test("a symbol path is one short stroke inside the box", () => {
  assert.equal(cleanPath(bike), bike);
  assert.equal(cleanPath("M10 10 L20 20 M30 30 L40 40"), "M10 10 L20 20 M30 30 L40 40"); // a pen lift is fine
  assert.equal(cleanPath("M1 1 L2 2 M3 3 L4 4 M5 5 L6 6 M7 7 L8 8"), null); // four strokes
  assert.equal(cleanPath("M0 0 L500 500"), null); // outside the box
  assert.equal(cleanPath(`M0 0 ${"L10 10 ".repeat(25)}`), null); // too many segments
  assert.equal(cleanPath("<script>"), null);
});

test("symbols must be said, never food, at most four per seat", () => {
  const texts = { A: "On the rooftop with my cat and the sun, a bus ticket, the window, a bike", B: "My mum made Maggi in a steel bowl after school on the train" };
  const raw = {
    cue: "You both shared a kitchen",
    symbols: [
      { seat: "A" as const, word: "rooftop", path: bike }, { seat: "A" as const, word: "cat", path: bike },
      { seat: "A" as const, word: "sun", path: bike }, { seat: "A" as const, word: "ticket", path: bike },
      { seat: "A" as const, word: "window", path: bike }, // a fifth for A
      { seat: "B" as const, word: "bowl", path: bike }, // a cooking thing
      { seat: "B" as const, word: "Maggi", path: bike }, // food
      { seat: "B" as const, word: "train", path: bike },
      { seat: "B" as const, word: "balcony", path: bike }, // never said
    ],
  };
  const result = cleanListening(raw, "q2", texts);
  assert.deepEqual(result.symbols.map((item) => `${item.seat}:${item.word}`), ["A:rooftop", "A:cat", "A:sun", "A:ticket", "B:train"]);
  assert.equal(result.cue, "You both shared a kitchen.");
});

test("the cue line falls back unless it starts with You both and is short", () => {
  assert.equal(cleanListening({ cue: "Food brings people together in many ways", symbols: [] }, "q2", { A: "", B: "" }).cue, CUE_FALLBACK);
  assert.equal(cleanListening({ cue: "You both shared a kitchen.", symbols: [] }, "q3", { A: "", B: "" }).cue, null);
});

test("plate messages avoid the banned words and never repeat", () => {
  const raw = {
    messages: { A: "They carry your rooftop Sundays now.", B: "They carry your rooftop Sundays now." },
    bubble: { link: "Two Sunday kitchens, so one plate.", dish: "Her coconut fish in his masala, crisp on top.", why: "One plate, because you listened to each other." },
    ingredients: "Crisp fish · coconut sauce · masala noodles",
  };
  assert.deepEqual(cleanWords(raw, ["Fish"]).messages, { A: "They carry your rooftop Sundays now.", B: FALLBACK_MESSAGE });
  const banned = cleanWords({ ...raw, messages: { A: "Remember the stranger who listened to you.", B: "Will you keep cooking for them?" } }, ["Fish"]);
  assert.deepEqual(banned.messages, { A: FALLBACK_MESSAGE, B: FALLBACK_MESSAGE });
  assert.equal(cleanWords({ ...raw, bubble: { ...raw.bubble, why: "Because AI said so." } }, ["Fish"]).bubble.why, "One plate, because you listened to each other.");
  assert.equal(cleanWords(raw, ["Fish"]).signature, "Two stories. One table.");
});

test("a word Claude couldn't draw cleanly is drawn from the table's own set", () => {
  const texts = { A: "the cat sat on the rooftop", B: "" };
  const result = cleanListening({ cue: "", symbols: [{ seat: "A", word: "cat", path: "not a path" }, { seat: "A", word: "rooftop", path: "M0 0 L999 999" }] }, "q3", texts);
  assert.deepEqual(result.symbols.map((item) => item.word), ["cat", "rooftop"]);
  assert.ok(result.symbols.every((item) => item.d.startsWith("M")));
});

test("the words in the team's own stories have a drawing to fall back on", async () => {
  const { doodleFor } = await import("./symbol-doodles.ts");
  for (const word of ["coast", "beach", "podcast", "space", "skills", "career", "hostel", "train", "window"]) assert.ok(doodleFor(word), word);
  assert.equal(doodleFor("coconut"), null); // food is never drawn
});
