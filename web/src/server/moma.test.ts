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
    kind: "print", year: 1970, description: "",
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

// ---------- Always a work: the stories, then mood, then food, then broad words, then a stored work ----------

const plate = { components: [{ id: "dal", label: "Dal" }, { id: "egg", label: "Fried egg" }], combination: "Dal and rice with an egg on top." };
const searchFor = (terms: Record<string, unknown[]>) => (url: URL) => Response.json({ objects: terms[url.searchParams.get("search") ?? ""] ?? [] });
const searchedTerms = () => requests.map((url) => url.searchParams.get("search"));

test("when neither the stories nor the mood find a work, a food match goes to the normal pick", async () => {
  mockFetch(searchFor({ dal: [raw(1, "Dal Bowl")] }));
  const calls: string[] = [];
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["comfort"] }, {
    choose: async (by, results) => { calls.push(by); return results[0].works.map((work) => ({ ...work, term: "dal", match: "claude", linked_component_id: "dal", connection: "Your dal shares this print's bowl." })); },
  });
  assert.deepEqual(calls, ["food"]);
  assert.deepEqual(searchedTerms(), ["comfort", "dal"]);
  assert.equal(result.matcher, "claude");
  assert.equal(result.fallback, undefined);
  assert.deepEqual(result.works.map((item) => [item.objectNumber, item.match]), [["1.2026", "claude"]]);
});

test("the stories' mood words are searched before the food, and the work is marked mood", async () => {
  mockFetch(searchFor({ comfort: [raw(2, "Comforter"), raw(3, "Comfort"), raw(4, "Small Comforts")], homecoming: [raw(5, "Homecoming", { classification: "Photograph" })] }));
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["Comfort", "homecoming", "!!"] });
  assert.deepEqual(searchedTerms(), ["comfort", "homecoming"]);
  assert.equal(result.fallback, "mood");
  assert.equal(result.matcher, "title");
  assert.deepEqual(result.searched, ["comfort", "homecoming"]);
  // "Comforter" is not the word comfort; "Small Comforts" isn't either.
  assert.deepEqual(result.works.map((item) => [item.objectNumber, item.match, item.term]), [["3.2026", "mood", "comfort"], ["5.2026", "mood", "homecoming"]]);
  assert.equal(result.works[1].connection, "For two stories of homecoming, a photograph called Homecoming.");
});

test("Claude chooses by feeling before it is asked about the food", async () => {
  mockFetch(searchFor({ dal: [raw(1, "Dal Bowl")], family: [raw(6, "Family")] }));
  const calls: string[] = [];
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["family"] }, {
    choose: async (by, results) => {
      calls.push(by);
      return by === "food" ? [] : results[0].works.map((work) => ({ ...work, term: "family", match: "mood", linked_component_id: "", connection: "A print called Family, for two stories of being cooked for." }));
    },
  });
  assert.deepEqual(calls, ["mood"]);
  assert.deepEqual(searchedTerms(), ["family"]);
  assert.equal(result.matcher, "claude");
  assert.equal(result.fallback, "mood");
  assert.deepEqual(result.works.map((item) => [item.objectNumber, item.match]), [["6.2026", "mood"]]);
});

test("when the mood words find nothing, broad table words are searched", async () => {
  mockFetch(searchFor({ "still life": [raw(7, "Still Life with Lemons")] }));
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["longing"] });
  assert.deepEqual(searchedTerms(), ["longing", "dal", "table", "still life", "family", "home", "garden"]);
  assert.equal(result.fallback, "broad");
  assert.deepEqual(result.works.map((item) => [item.objectNumber, item.match]), [["7.2026", "mood"]]);
  assert.equal(result.works[0].connection, "Set beside your two stories, a print called Still Life with Lemons.");
});

test("first, words from the stories find artists who lived the same things, chosen by Claude", async () => {
  mockFetch(searchFor({ mother: [raw(8, "My Mother")], homecoming: [raw(9, "Homecoming")], dal: [raw(1, "Dal Bowl")] }));
  const calls: string[] = [];
  const result = await findCollectionWorks({
    ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["comfort"],
    origins: [{ slot: "A", summary: "His mom hid peas in his Maggi." }],
    said: [{ slot: "B", text: "I just booked a ticket home." }],
  }, {
    themes: async () => ["homecoming", "rice"],
    choose: async (by, results) => { calls.push(by); return results.flatMap((r) => r.works).map((work) => ({ ...work, term: "mother", match: "claude", linked_component_id: "", connection: "An artist's mother, like his." })); },
  });
  // Claude's words first, then the ones read from the stories; never the food.
  assert.deepEqual(searchedTerms(), ["homecoming", "rice", "mother", "home", "journey"]);
  assert.deepEqual(calls, ["story"]);
  assert.equal(result.matcher, "claude");
  assert.equal(result.fallback, undefined);
  assert.deepEqual(result.works.map((item) => item.objectNumber).sort(), ["8.2026", "9.2026"]);
});

test("without Claude, a story word's title match alone isn't enough: the search goes on", async () => {
  mockFetch(searchFor({ mother: [raw(8, "My Mother")], comfort: [raw(3, "Comfort")] }));
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["comfort"], origins: [{ slot: "A", summary: "His mother cooked." }] });
  assert.deepEqual(searchedTerms(), ["mother", "kitchen", "comfort"]);
  assert.equal(result.fallback, "mood");
});

test("when every search is empty, a stored work chosen by mood stands in", async () => {
  mockFetch(() => Response.json({ objects: [] }));
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["the sea"] });
  assert.equal(result.fallback, "stored");
  assert.deepEqual(result.works.map((item) => [item.title, item.match]), [["Mouth of a Fish", "mood"]]);
  assert.equal(result.works[0].connection, "For two stories of the sea, a photograph called Mouth of a Fish.");
  assert.match(result.note ?? "", /stored on 2026-11-30/);
});

test("when MoMA can't be reached or has no token, a stored work still comes back", async () => {
  mockFetch(() => { throw new TypeError("fetch failed"); });
  const down = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: ["warmth"] });
  assert.deepEqual(down.works.map((item) => [item.title, item.match, item.connection]),
    [["Made With Love: Noodles", "mood", "For two stories of warmth, a drawing called Made With Love: Noodles."]]);
  delete process.env.MOMA_API_TOKEN;
  const noToken = await findCollectionWorks({ ...plate, searches: [], moods: [] });
  assert.equal(noToken.fallback, "stored");
  assert.deepEqual(noToken.works.map((item) => item.title), ["Made With Love: Noodles"]);
  assert.equal(noToken.works[0].connection, "Set beside your two stories, a drawing called Made With Love: Noodles.");
});

// ---------- Several kinds of work, recent ones first, up to four ----------

test("classifications, departments and media become the kind a visitor would name", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "A", { classification: "Film", medium: "35mm film, color, sound" }),
    raw(2, "B", { classification: "Video", medium: "Video (color, sound)" }),
    raw(3, "C", { classification: "Media", medium: "Two-channel video installation" }),
    raw(4, "D", { classification: "Audio", medium: "Sound recording" }),
    raw(5, "E", { classification: "Illustrated Book", medium: "Illustrated book with ten lithographs" }),
    raw(6, "F", { classification: "Performance", medium: "Performance" }),
    raw(7, "G", { classification: "Photograph", medium: "Gelatin silver print" }),
    raw(8, "H", { classification: "", department: "Film", medium: "" }),
    raw(9, "I", { classification: "Architecture", medium: "Ink drawing" }),
    raw(10, "J", { classification: "Design", medium: "Plastic" }),
  ] }));
  const works = await searchCollection("anything");
  assert.deepEqual(Object.fromEntries(works.map((item) => [item.title, item.kind])), {
    A: "film", B: "video", C: "video", D: "sound work", E: "book", F: "performance", G: "photograph", H: "film", I: "drawing", J: "work",
  });
});

test("the year comes from dateBegin, else the first year in the dated text; descriptions are plain and short", async () => {
  mockFetch(() => Response.json({ objects: [
    raw(1, "A", { dateBegin: 1998, dated: "1998–2003" }),
    raw(2, "B", { dateBegin: 0, dated: "c. 1985" }),
    raw(3, "C", { dateBegin: "", dated: "n.d." }),
    raw(4, "D", { description: `<p>A   kitchen</p>\n<b>table</b>${"x".repeat(400)}` }),
  ] }));
  const works = await searchCollection("anything");
  assert.deepEqual(works.map((item) => item.year), [1998, 1985, null, 1970]);
  assert.match(works[3].description, /^A kitchen table x+$/);
  assert.equal(works[3].description.length, 300);
});

test("among equally ranked results, a work of our time comes first", async () => {
  mockFetch(() => Response.json({ objects: [raw(1, "Kitchen", { dateBegin: 1931 }), raw(2, "Kitchen", { dateBegin: 2004 })] }));
  assert.deepEqual((await searchCollection("kitchen")).map((item) => item.year), [2004, 1931]);
});

test("up to four works reach the table, works of our time first, each with its kind and no description", async () => {
  mockFetch(searchFor({ fish: [
    raw(1, "Fish Market", { dateBegin: 1931, classification: "Photograph", thumbnail: "https://api.moma.org/1.jpg" }),
    raw(2, "Fishing Village", { dateBegin: 1955 }),
    raw(3, "Fish Song", { dateBegin: 1999, classification: "Audio", medium: "Sound recording", description: "Catalogue text" }),
    raw(4, "Fish Story", { dateBegin: 2011, classification: "Video", thumbnail: "https://api.moma.org/4.jpg" }),
    raw(5, "Fish Book", { dateBegin: 1972, classification: "Illustrated Book" }),
  ] }));
  const result = await findCollectionWorks({ ...plate, searches: [{ term: "fish", component_id: "dal" }] }, {
    choose: async (_by, results) => results[0].works.map((work) => ({
      objectNumber: work.objectNumber, title: work.title, artist: work.artist, date: work.date, medium: work.medium, classification: work.classification,
      creditLine: work.creditLine, onView: work.onView, thumbnail: work.thumbnail, url: work.url, kind: work.kind, year: work.year,
      term: "fish", match: "claude" as const, linked_component_id: "", connection: "For the left seat's father on the river.",
    })).sort((a, b) => Number(a.objectNumber.split(".")[0]) - Number(b.objectNumber.split(".")[0])),
  });
  // Claude's order was 1, 2, 3, 4, 5. The two of our time lead, the one with an image first; the rest keep Claude's order.
  assert.deepEqual(result.works.map((item) => [item.title, item.kind, item.year]), [
    ["Fish Story", "video", 2011], ["Fish Song", "sound work", 1999], ["Fish Market", "photograph", 1931], ["Fishing Village", "print", 1955],
  ]);
  assert.ok(!JSON.stringify(result).includes("Catalogue text"));
});

test("Claude's chooser receives the stories, and the free title matches also stop at four", async () => {
  mockFetch(searchFor({ fish: Array.from({ length: 9 }, (_, index) => raw(index + 1, `Fish ${index + 1}`, { classification: ["Print", "Film", "Photograph"][index % 3] })) }));
  let seen: unknown = null;
  await findCollectionWorks({ ...plate, searches: [{ term: "fish", component_id: "dal" }], origins: [{ slot: "A", summary: "Her father fried fish." }, { slot: "C" as "A", summary: "x" }] }, {
    choose: async (_by, _results, input) => { seen = input.origins; return []; },
  });
  assert.deepEqual(seen, [{ slot: "A", summary: "Her father fried fish." }]);
  const free = await findCollectionWorks({ ...plate, searches: [{ term: "fish", component_id: "dal" }] });
  assert.equal(free.works.length, 4);
  assert.deepEqual(free.works.map((item) => item.kind), ["print", "film", "photograph", "print"]);
});

test("every fallback still gives at least one work", async () => {
  for (const respond of [() => Response.json({ objects: [] }), () => new Response("down", { status: 503 }), () => { throw new TypeError("fetch failed"); }]) {
    mockFetch(respond);
    const result = await findCollectionWorks({ ...plate, searches: [{ term: "dal", component_id: "dal" }], moods: [] }, { choose: async () => [] });
    assert.ok(result.works.length >= 1);
    assert.equal(result.fallback, "stored");
  }
});
