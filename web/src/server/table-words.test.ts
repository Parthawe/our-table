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
  for (const word of ["coast", "beach", "podcast", "space", "skills", "career", "hostel", "train", "window", "aunt", "father", "mom", "leaves", "leaf", "mac mini", "device", "laptop", "videos"]) assert.ok(doodleFor(word), word);
  assert.equal(doodleFor("coconut"), null); // food is never drawn
});

// A real pair's spoken answers (December 2), as the browser's recognizer heard them.
const december2 = {
  q2: {
    A: "It reminds me of my aunt she used to cook it for me when I would go visit. It's made out of leaves, and those leaves were made in the garden where I used to live. So that was the experience of picking up the leaves and actually making parts from the leaves which are cut at that particular moment.",
    B: "I would say fried coconut fish with tomato base that my father would cook for us every time we come back from the beach in the Dominican Republic. He grew up on the coast in the south of the Dominican Republic, and it's a really cozy and warm meal that I love.",
  },
  q3: {
    A: "Something good which happened was I got my first Mac Mini, so I'm quite excited to have a new device which I can offload and put my AI to work too.",
    B: "I'm really happy for my mom because I helped her build her own podcast. Now she's editing her own videos with the help of AI. And I'm excited about my own space, my own little house. And I'm also excited about having a bike that I can take around the city.",
  },
};

test("the December 2 answers draw their people, places and things, never their food", () => {
  // Claude's paths fail the checks here, so every symbol must come from the table's own drawings.
  const unusable = "M1 1 L2 2 M3 3 L4 4 M5 5 L6 6 M7 7 L8 8";
  const say = (seat: "A" | "B", word: string) => ({ seat, word, path: unusable });
  const meal = cleanListening({ cue: "You both cooked with family", symbols: [
    say("A", "aunt"), say("A", "leaves"), say("A", "leaf"), say("A", "garden"),
    say("B", "coconut fish"), say("B", "tomato"), say("B", "father"), say("B", "beach"), say("B", "coast"),
  ] }, "q2", december2.q2);
  // "leaf" is the leaves again; the coast is drawn like the beach, so it isn't drawn twice.
  assert.deepEqual(meal.symbols.map((item) => `${item.seat}:${item.word}`), ["A:aunt", "A:leaves", "A:garden", "B:father", "B:beach"]);
  assert.equal(meal.cue, "You both cooked with family.");

  const news = cleanListening({ cue: "", symbols: [
    say("A", "Mac Mini"), say("A", "device"), say("A", "AI"),
    say("B", "mom"), say("B", "podcast"), say("B", "videos"), say("B", "house"), say("B", "bike"),
  ] }, "q3", december2.q3);
  assert.deepEqual(news.symbols.map((item) => `${item.seat}:${item.word}`), ["A:mac mini", "B:mom", "B:podcast", "B:videos", "B:house"]);
});

test("Claude's own drawings pass for words said in another form, and unsaid words never do", () => {
  let n = 0;
  const say = (seat: "A" | "B", word: string) => ({ seat, word, path: `M10 ${10 + (n += 1)} L90 50` });
  const result = cleanListening({ cue: "", symbols: [
    say("A", "leaf"), say("A", "aunt's garden"), say("A", "computer"),
    say("B", "Dominican Republic"), say("B", "dad"), say("B", "bus"),
  ] }, "q2", { ...december2.q2, B: `${december2.q2.B} We took the bus.` });
  assert.deepEqual(result.symbols.map((item) => `${item.seat}:${item.word}`), ["A:leaf", "A:aunt's garden", "B:dominican republic", "B:bus"]);
});

test("said() matches plurals, possessives and short words", async () => {
  const { said, sameWord } = await import("../lib/symbol-words.ts");
  assert.ok(said("leaf", "picking up the leaves"));
  assert.ok(said("leaves", "a fallen leaf"));
  assert.ok(said("bus", "we took the bus"));
  assert.ok(said("aunt", "my aunt's house"));
  assert.ok(said("Mac Mini", "I got my first mac mini"));
  assert.ok(!said("AI", "my AI")); // too short to draw
  assert.ok(!said("mini van", "I got my first mac mini"));
  assert.ok(!said("garden", "we guarded it")); // a whole word, not part of one
  assert.ok(sameWord("leaf", "leaves"));
  assert.ok(!sameWord("mac mini", "mini"));
});

test("the table's own drawings stay line drawings in the box, and the prompt's examples pass the checks", async () => {
  const { doodleList } = await import("./symbol-doodles.ts");
  for (const [words, d] of doodleList) {
    assert.match(d, /^M[MLQZ0-9 .\-]+$/, words[0]);
    assert.ok((d.match(/M/g) ?? []).length <= 4, `${words[0]}: at most four pen strokes`);
    const numbers = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    assert.ok(numbers.every((value) => value >= 0 && value <= 100), `${words[0]}: inside the box`);
  }
  const { LISTEN_SYSTEM } = await import("./live.ts");
  const examples = [...LISTEN_SYSTEM.matchAll(/^- \w+: (M[^\n]+)$/gm)].map((match) => match[1]);
  assert.equal(examples.length, 3);
  for (const example of examples) assert.equal(cleanPath(example), example);
});
