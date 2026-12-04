import test from "node:test";
import assert from "node:assert/strict";
import { finishOrder, kindGroup, momaDisplayImage, momaImage, momaPage, ofOurTime, timeBased, workYear } from "./moma-media.ts";

test("a frame may also show moma.org's own media, never another page or host", () => {
  assert.equal(momaDisplayImage("https://www.moma.org/media/abc.jpg?sha=1"), "https://www.moma.org/media/abc.jpg");
  assert.equal(momaDisplayImage("https://api.moma.org/x.jpg"), "https://api.moma.org/x.jpg");
  for (const bad of ["https://www.moma.org/x.jpg", "http://www.moma.org/media/x.jpg", "https://moma.org.evil.example/media/x.jpg", "https://www.moma.org:444/media/x.jpg", 7])
    assert.equal(momaDisplayImage(bad), null, String(bad));
});

test("only https api.moma.org images pass, stripped of query and fragment", () => {
  assert.equal(momaImage("https://api.moma.org/Images/Size1/Images/1772_2001.jpg"), "https://api.moma.org/Images/Size1/Images/1772_2001.jpg");
  assert.equal(momaImage(" https://api.moma.org/x.jpg?token=secret#frag "), "https://api.moma.org/x.jpg");
  for (const bad of [
    "http://api.moma.org/x.jpg", "https://api.moma.org.evil.example/x.jpg", "https://evil.example/api.moma.org/x.jpg", "https://www.moma.org/x.jpg",
    "https://user:pass@api.moma.org/x.jpg", "https://api.moma.org:444/x.jpg", "javascript:alert(1)", "data:image/png;base64,AAAA", "", 42, null,
  ]) assert.equal(momaImage(bad), null, String(bad));
});

test("a work's page must be a numbered moma.org collection page", () => {
  assert.equal(momaPage("https://www.moma.org/collection/works/83840"), "https://www.moma.org/collection/works/83840");
  for (const bad of [
    "http://www.moma.org/collection/works/83840", "https://moma.org/collection/works/83840", "https://www.moma.org/collection/works/0",
    "https://www.moma.org/collection/works/83840?x=1", "https://www.moma.org/collection/works/83840#a", "https://www.moma.org/collection/works/abc",
    "https://www.moma.org.evil.example/collection/works/1", "https://www.moma.org/audio/playlist/1", "javascript:alert(1)", undefined,
  ]) assert.equal(momaPage(bad), null, String(bad));
});

test("years and our time", () => {
  assert.equal(workYear(2019, "2019"), 2019);
  assert.equal(workYear(0, "c. 1963–64"), 1963);
  assert.equal(workYear("", "n.d."), null);
  assert.equal(workYear(99999, ""), null);
  assert.ok(ofOurTime(1980));
  assert.ok(!ofOurTime(1979));
  assert.ok(!ofOurTime(null));
});

test("kinds group for mixing, and time-based kinds are named", () => {
  assert.deepEqual(["film", "video", "performance", "sound work", "book", "print"].map(kindGroup), ["moving", "moving", "moving", "sound", "words", "picture"]);
  assert.deepEqual(["film", "video", "sound work", "performance", "book", undefined].map(timeBased), [true, true, true, true, false, false]);
});

test("finish order puts up to two works of our time first, one with an image leading", () => {
  const w = (name: string, year: number | null, thumbnail: string | null = null) => ({ name, year, thumbnail });
  const order = (works: ReturnType<typeof w>[]) => finishOrder(works).map((item) => item.name);
  assert.deepEqual(order([w("old", 1930, "i"), w("new", 2001), w("newer", 2015, "i"), w("newest", 2020)]), ["newer", "new", "old", "newest"]);
  assert.deepEqual(order([w("a", 1930), w("b", 1950)]), ["a", "b"], "nothing recent: Claude's order stands");
  assert.deepEqual(order([w("a", 1930), w("b", 1990)]), ["b", "a"]);
  // The replay's stored works have no year, so they keep their order.
  assert.deepEqual(finishOrder([{ thumbnail: "x" }, { thumbnail: null }]).length, 2);
});
