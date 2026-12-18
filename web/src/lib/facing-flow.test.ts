import test from "node:test";
import assert from "node:assert/strict";
import {
  clipWords,
  NOTES, advance, attribute, canSlide, gatherPhrase, startPhrases, deleteLetter, emptyName, NAME_MAX, hear, heardText, moveCursor, nameText, noteIndex, slide, startFlow,
  startHeard, typeLetter, type SlideContext,
} from "./facing-flow.ts";

const free: SlideContext = { micOn: false, nameReady: false };
const listening: SlideContext = { micOn: true, nameReady: false };

test("the notes are the storyboard's: an instruction, five questions, then the keep choice; only Q2 and Q4 are recorded", () => {
  assert.deepEqual(NOTES.map((note) => note.key), ["intro", "q1", "q2", "q3", "q4", "q5", "keep"]);
  assert.deepEqual(NOTES.filter((note) => note.record).map((note) => [note.key, note.record]), [["q2", "meal"], ["q3", "news"], ["q4", "listening"]]);
  assert.ok(NOTES.every((note) => !/\d\./.test(note.text)), "no numbers on the notes");
  // The table's tutorial (a drawn finger on this note) teaches the same gesture the note names.
  assert.match(NOTES[noteIndex("intro")].text, /^Hold this note and swipe it to the right/);
});

test("the next note comes only when both seats have slid theirs; one slide leaves that seat waiting", () => {
  let state = startFlow();
  state = slide(state, "A", free);
  assert.equal(state.index, 0);
  assert.deepEqual(state.slid, { A: true, B: false });
  assert.equal(canSlide(state, "A", free), false, "A can't slide twice");
  assert.equal(slide(state, "A", free), state);
  state = slide(state, "B", free);
  assert.equal(state.index, 1);
  assert.deepEqual(state.slid, { A: false, B: false });
});

test("a spoken question is taken in turns: A talks and passes, then B", () => {
  let state = startFlow(noteIndex("q1"));
  assert.equal(state.turn, "A");
  assert.equal(canSlide(state, "B", free), false, "B waits for A");
  state = slide(state, "A", free);
  assert.equal(state.index, noteIndex("q1"));
  assert.equal(state.turn, "B");
  assert.equal(canSlide(state, "A", free), false);
  state = slide(state, "B", free);
  assert.equal(state.index, noteIndex("q2"));
  assert.equal(state.turn, "A", "each question starts with A");
  assert.equal(startFlow(noteIndex("intro")).turn, null, "the instruction note isn't taken in turns");
  assert.equal(startFlow(noteIndex("q5")).turn, null, "the name is typed together");
});

test("safety net: with the microphone on, a turn passes only once that person has been heard, or after a wait", () => {
  let state = startFlow(noteIndex("q1"));
  assert.equal(canSlide(state, "A", listening), false);
  state = hear(state, "A");
  assert.equal(canSlide(state, "A", listening), true);
  state = slide(state, "A", listening);
  assert.equal(canSlide(state, "B", listening), false, "B hasn't spoken yet");
  assert.equal(canSlide(state, "B", { ...listening, patient: true }), true, "after a wait the net lets go");
  assert.equal(canSlide(startFlow(noteIndex("intro")), "A", listening), true, "the instruction note isn't spoken");
  assert.equal(canSlide(startFlow(noteIndex("q1")), "A", free), true, "without a microphone the notes slide freely");
});

test("the naming note slides once the name has letters, and an extra gate can hold any note", () => {
  const q5 = startFlow(noteIndex("q5"));
  assert.equal(canSlide(q5, "A", free), false);
  assert.equal(canSlide(q5, "A", { ...free, nameReady: true }), true);
  assert.equal(canSlide(startFlow(), "A", { ...free, gate: () => false }), false);
});

test("the hidden key moves both seats on, whatever the safety net says", () => {
  const state = advance(hear(startFlow(noteIndex("q2")), "A"));
  assert.equal(state.index, noteIndex("q3"));
  assert.deepEqual(state.heard, { A: false, B: false });
});

test("each phrase goes to the louder seat's channel", () => {
  let heard = startHeard();
  heard = attribute(heard, "My grandmother made rice", [10, 1], 1000);
  heard = attribute(heard, "On Sundays we ate on the roof", [1, 10], 2000);
  heard = attribute(heard, "  ", [10, 1], 2500);
  assert.equal(heardText(heard, "A"), "My grandmother made rice");
  assert.equal(heardText(heard, "B"), "On Sundays we ate on the roof");
});

test("with one shared microphone, A answers first and the answer passes to B after a pause", () => {
  let heard = startHeard();
  heard = attribute(heard, "My dad fried the fish whole on Sundays", [5, 5], 1000);
  heard = attribute(heard, "and let me pick the tail", [5, 5], 2000); // no pause yet: still A
  heard = attribute(heard, "Mum made Maggi when I was sick", [5, 5], 6000); // a 4 s pause after 13 words: B
  heard = attribute(heard, "with peas", [5, 5], 6500);
  assert.equal(heardText(heard, "A"), "My dad fried the fish whole on Sundays and let me pick the tail");
  assert.equal(heardText(heard, "B"), "Mum made Maggi when I was sick with peas");
});

test("two people type one name at once; each letter keeps its writer and both cursors stay put", () => {
  let name = emptyName();
  for (const ch of "Arroz") name = typeLetter(name, "A", ch);
  name = moveCursor(name, "B", 99);
  for (const ch of " del Sunday") name = typeLetter(name, "B", ch);
  assert.equal(nameText(name), "Arroz del Sunday");
  assert.equal(name.letters[0].by, "A");
  assert.equal(name.letters.at(-1)?.by, "B");
  assert.deepEqual(name.cursor, { A: 16, B: 16 }, "A's cursor was at the end, so it stays at the end");
  // A moves back into the middle and types there: B's cursor moves along with the text.
  name = moveCursor(name, "A", -11);
  name = typeLetter(name, "A", "!");
  assert.equal(nameText(name), "Arroz! del Sunday");
  assert.deepEqual(name.cursor, { A: 6, B: 17 });
  // A deletes it again; B's cursor moves back.
  name = deleteLetter(name, "A");
  assert.deepEqual(name.cursor, { A: 5, B: 16 });
  assert.equal(deleteLetter(emptyName(), "A").letters.length, 0);
});

test("both appending at the end stay at the end", () => {
  let name = emptyName();
  name = typeLetter(name, "A", "a");
  name = typeLetter(name, "B", "b");
  name = typeLetter(name, "A", "c");
  assert.equal(nameText(name), "abc");
  assert.deepEqual(name.cursor, { A: 3, B: 3 });
});

test("a name stops at its limit; a typed memory may run longer", () => {
  let name = emptyName();
  for (let i = 0; i < NAME_MAX + 5; i += 1) name = typeLetter(name, "A", "x");
  assert.equal(name.letters.length, NAME_MAX);
  let memory = emptyName();
  for (let i = 0; i < NAME_MAX + 5; i += 1) memory = typeLetter(memory, "B", "y", 160);
  assert.equal(memory.letters.length, NAME_MAX + 5);
});

test("phrases gather until a few words of a thought, then ask; four asks per person at most", () => {
  let state = startPhrases();
  let step = gatherPhrase(state, "A", "On the rooftop");
  assert.equal(step.ask, null);
  step = gatherPhrase(step.state, "A", "my dad fried fish");
  assert.equal(step.ask, "On the rooftop my dad fried fish");
  assert.equal(step.state.text.A, "");
  state = step.state;
  for (let i = 0; i < 3; i += 1) state = gatherPhrase(state, "A", "and then the cat jumped on the ledge").state;
  assert.equal(state.asked.A, 4);
  assert.equal(gatherPhrase(state, "A", "a bike, a train, a long walk to the river").ask, null);
  assert.equal(gatherPhrase(state, "B", "my mum sat on the edge of my bed").ask, "my mum sat on the edge of my bed");
});

test("a long answer is shortened at a word, never refused", () => {
  const words = Array.from({ length: 800 }, (_, i) => `word${i}`).join(" ");
  const short = clipWords(words, 2500);
  assert.ok(short.length <= 2500 && short.length > 2000);
  assert.ok(words.startsWith(short) && !short.endsWith(" "));
  assert.ok(/word\d+$/.test(short), "ends on a whole word");
  assert.equal(clipWords("a short meal", 2500), "a short meal");
});
