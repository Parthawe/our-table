import type { MomaWork } from "./live-types";

// The replay's three MoMA works, chosen by Alfonssette and Parth on December 4 from MoMA's collection
// pages (moma.org/collection/works/<id>). Title, artist, date, medium, credit line and object number are
// as those pages give them; the images are MoMA's own. Their links to the two stories and their why-lines
// are in explore-texts.ts (REPLAY_WORK_LINKS). The replay shows them newest first. Caycedo's title drops
// its series ("from the series Cosmoatarrayas") so the open card fits the screen.
const work = (fields: Omit<MomaWork, "onView" | "term" | "match" | "linked_component_id" | "connection" | "kind" | "year"> & { kind: string; year: number }): MomaWork => ({
  ...fields, onView: false, term: "", match: "claude", linked_component_id: "", connection: "",
});

export const REPLAY_WORKS: MomaWork[] = [
  work({
    objectNumber: "770.2022", title: "Spiral for Shared Dreams", artist: "Carolina Caycedo", date: "2022",
    medium: "Nylon, polypropylene, hemp, dye, and metal", classification: "Installation", kind: "installation", year: 2022,
    creditLine: "Gift of the Fund for the Twenty First Century, Latin American and Caribbean Fund, and Adriana Cisneros de Griffin",
    thumbnail: "https://www.moma.org/media/W1siZiIsIjU1MjU1NSJdLFsicCIsImNvbnZlcnQiLCItcXVhbGl0eSA5MCAtcmVzaXplIDUxMng1MTJcdTAwM2UiXV0.jpg",
    url: "https://www.moma.org/collection/works/439218",
  }),
  work({
    objectNumber: "SC6.1977.7", title: "Plastic Food “Soba Noodles”", artist: "Unidentified Japanese Manufacturer, Kappabashi, Tokyo, Japan", date: "c.1975",
    medium: "Plastic", classification: "Design", kind: "design object", year: 1975,
    creditLine: "Greta Daniel Fund and Yale University Fund",
    thumbnail: "https://www.moma.org/media/W1siZiIsIjI3OTIyMCJdLFsicCIsImNvbnZlcnQiLCItcXVhbGl0eSA5MCAtcmVzaXplIDUxMng1MTJcdTAwM2UiXV0.jpg",
    url: "https://www.moma.org/collection/works/139349",
  }),
  work({
    objectNumber: "241.1992", title: "Overseas Letter", artist: "Louise Bourgeois", date: "1943-1945",
    medium: "Lithograph", classification: "Print", kind: "print", year: 1943,
    creditLine: "Gift of the artist",
    thumbnail: "https://www.moma.org/media/W1siZiIsIjE2NjUyNCJdLFsicCIsImNvbnZlcnQiLCItcXVhbGl0eSA5MCAtcmVzaXplIDUxMng1MTJcdTAwM2UiXV0.jpg",
    url: "https://www.moma.org/collection/works/65051",
  }),
];
