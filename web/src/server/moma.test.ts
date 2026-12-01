import test from "node:test";
import assert from "node:assert/strict";
import { searchCollection } from "./moma.ts";
import { findCollectionWorks } from "./live.ts";

// fetch is replaced for every test here; nothing reaches api.moma.org or Claude.
const realFetch = globalThis.fetch;
let requests: URL[] = [];
function mockFetch(respond: (url: URL) => Response | Promise<Response>) {
  requests = [];
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    requests.push(url);
    return respond(url);
  }) as typeof fetch;
}
test.beforeEach(() => {
  process.env.MOMA_API_TOKEN = "test-token-not-real";
  delete process.env.ANTHROPIC_API_KEY;
});
test.after(() => {
  globalThis.fetch = realFetch;
  delete process.env.MOMA_API_TOKEN;
});

const raw = (objectID: unknown, title: string, extra: Record<string, unknown> = {}) => ({
  objectID, objectNumber: `${objectID}.2026`, title, displayName: " Test Artist ", dated: "1970", medium: "Lithograph",
  classification: "Print", creditLine: "Gift", onView: 0, thumbnail: "", ...extra,
});

test("search uses the title search type and normalizes MoMA objects", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(11, "Fish Market", { thumbnail: "https://api.moma.org/collection/thumbs/11.jpg", onView: "1" }),
    raw(12, "Still Life", { dated: "", displayDate: "c. 1920" }),
  ] }));
  const works = await searchCollection("fish");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].origin + requests[0].pathname, "https://api.moma.org/api/objects");
  assert.equal(requests[0].searchParams.get("searchtype"), "title");
  assert.equal(requests[0].searchParams.get("search"), "fish");
  assert.deepEqual(works[0], {
    objectNumber: "11.2026", title: "Fish Market", artist: "Test Artist", date: "1970", medium: "Lithograph", classification: "Print",
    creditLine: "Gift", onView: true, thumbnail: "https://api.moma.org/collection/thumbs/11.jpg", url: "https://www.moma.org/collection/works/11",
  });
  assert.equal(works[1].date, "c. 1920");
});

test("only api.moma.org thumbnails are kept", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "A", { thumbnail: "https://api.moma.org/x.jpg" }),
    raw(2, "B", { thumbnail: "http://api.moma.org/x.jpg" }),
    raw(3, "C", { thumbnail: "https://api.moma.org.example.com/x.jpg" }),
    raw(4, "D", { thumbnail: "https://www.moma.org/media/x.jpg" }),
    raw(5, "E", { thumbnail: "javascript:alert(1)" }),
    raw(6, "F", { thumbnail: 7 }),
  ] }));
  const works = await searchCollection("anything");
  assert.deepEqual(works.map((item) => [item.title, item.thumbnail]), [
    ["A", "https://api.moma.org/x.jpg"], ["B", null], ["C", null], ["D", null], ["E", null], ["F", null],
  ]);
});

test("thumbnail credentials and query data never reach the browser", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "A", { thumbnail: "https://api.moma.org/x.jpg?token=private-test-token#secret" }),
    raw(2, "B", { thumbnail: "https://name:password@api.moma.org/x.jpg" }),
    raw(3, "C", { thumbnail: "https://api.moma.org:8443/x.jpg" }),
  ] }));
  const works = await searchCollection("anything");
  assert.deepEqual(works.map((item) => item.thumbnail), ["https://api.moma.org/x.jpg", null, null]);
  assert.ok(!JSON.stringify(works).includes("private-test-token"));
});

test("objects without a number, title or real object id are skipped", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "Kept"), raw("22", "Kept as string id"),
    raw(null, "Null id"), raw("", "Empty id"), raw(0, "Zero id"), raw(1.5, "Fractional id"), raw("abc", "Text id"),
    raw(3, ""), { ...raw(4, "No number"), objectNumber: "" }, null,
  ] }));
  const works = await searchCollection("anything");
  assert.deepEqual(works.map((item) => item.url), ["https://www.moma.org/collection/works/1", "https://www.moma.org/collection/works/22"]);
});

test("results with an image, then on view, then a whole-word title match rank first", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "Shellfish"), raw(2, "Fish"), raw(3, "Shellfish", { onView: 1 }), raw(4, "Shellfish", { thumbnail: "https://api.moma.org/4.jpg" }),
  ] }));
  assert.deepEqual((await searchCollection("fish")).map((item) => item.objectNumber), ["4.2026", "3.2026", "2.2026", "1.2026"]);
});

test("a missing token, an HTTP error, bad JSON or a network failure all give no results", async () => {
  delete process.env.MOMA_API_TOKEN;
  mockFetch(() => { throw new Error("should not be called"); });
  assert.deepEqual(await searchCollection("fish"), []);
  assert.equal(requests.length, 0);
  process.env.MOMA_API_TOKEN = "test-token-not-real";
  for (const respond of [
    () => new Response("server error", { status: 500 }),
    () => new Response("<html>", { status: 200 }),
    () => Response.json({ objects: "nope" }),
    () => { throw new TypeError("fetch failed"); },
  ]) {
    mockFetch(respond);
    assert.deepEqual(await searchCollection("fish"), []);
  }
});

test("without a Claude key the collection shelf uses free title matches", async () => {
  mockFetch((url) => {
    const term = url.searchParams.get("search");
    if (term === "fish") return Response.json({ objects: [raw(1, "Fish I", { classification: "Print" }), raw(2, "Fish II", { classification: "Print" })] });
    if (term === "coconut") return Response.json({ objects: [raw(3, "Coconut", { classification: "Photograph" })] });
    return Response.json({ objects: [] });
  });
  const result = await findCollectionWorks({
    searches: [{ term: "Fish", component_id: "fish" }, { term: "fish", component_id: "fish" }, { term: "coconut", component_id: "sauce" }, { term: "tea", component_id: "" }],
    components: [{ id: "fish", label: "Fried fish" }, { id: "sauce", label: "Coconut sauce" }],
    combination: "",
  });
  assert.deepEqual(requests.map((url) => url.searchParams.get("search")), ["fish", "coconut", "tea"]);
  assert.equal(result.matcher, "title");
  assert.deepEqual(result.searched, ["fish", "coconut", "tea"]);
  assert.deepEqual(result.works.map((item) => [item.objectNumber, item.linked_component_id]), [["1.2026", "fish"], ["3.2026", "sauce"], ["2.2026", "fish"]]);
});

test("when every search comes back empty, nothing is picked", async () => {
  mockFetch(() => Response.json({ objects: [] }));
  const result = await findCollectionWorks({ searches: [{ term: "fish", component_id: "fish" }], components: [{ id: "fish", label: "Fish" }], combination: "" });
  assert.deepEqual(result, { works: [], searched: ["fish"], matcher: "title" });
});
