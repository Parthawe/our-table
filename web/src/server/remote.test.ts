import test from "node:test";
import assert from "node:assert/strict";
import { greetRemote, readRemote, sendRemote } from "./remote.ts";

test("the phone's presses reach the screen in order, and only valid rooms and buttons count", () => {
  const room = "abc234";
  assert.equal(readRemote(room, "0")?.phone, false);
  assert.ok(greetRemote(room));
  assert.equal(readRemote(room, "0")?.phone, true, "a phone that said hello is connected");
  const first = sendRemote(room, "next");
  sendRemote(room, "pause");
  assert.deepEqual(readRemote(room, "0")?.items.map((item) => item.cmd), ["next", "pause"]);
  assert.deepEqual(readRemote(room, String(first))?.items.map((item) => item.cmd), ["pause"], "only what came after");
  assert.equal(sendRemote(room, "delete"), null);
  assert.equal(sendRemote("ABC", "next"), null);
  assert.equal(readRemote("../x", "0"), null);
});

test("a room forgets after two hours", () => {
  const room = "zzz999";
  readRemote(room, "0", 0);
  assert.ok(sendRemote(room, "next", 0));
  assert.equal(readRemote(room, "0", 3 * 60 * 60 * 1000)?.items.length, 0);
});

test("only a screen opens a room, and a room in use outlasts a flood of new ones", () => {
  assert.equal(sendRemote("nnn000", "next"), null, "a phone can't open a room");
  assert.equal(greetRemote("nnn000"), false);
  const screen = "scr001";
  readRemote(screen, "0");
  for (let i = 0; i < 400; i += 1) {
    readRemote(`f${String(i).padStart(5, "0")}`, "0");
    if (i % 50 === 0) readRemote(screen, "0"); // the screen keeps polling
  }
  assert.ok(sendRemote(screen, "next"), "the screen's room is still open");
});
