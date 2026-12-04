// MoMA Collection API (https://api.moma.org/Help). The token is a query parameter,
// so request URLs are never logged or returned to the browser.
// The search response (GetAltObjectViewModel, https://api.moma.org/Help/Api/GET-api-objects_token_searchtype_search)
// documents only image fields (imageID, thumbnail, fullImage); no audio or video URL.
import { momaImage, ofOurTime, workKind, workYear } from "../lib/moma-media.ts";

export type MomaCandidate = {
  objectNumber: string;
  title: string;
  artist: string;
  date: string;
  medium: string;
  classification: string;
  creditLine: string;
  onView: boolean;
  thumbnail: string | null;
  url: string;
  // film, video, sound work, book, photograph… from classification, medium and department.
  kind: string;
  // From dateBegin, else the first year in the dated text.
  year: number | null;
  // The catalogue description, for Claude only; checks.ts publicWork() keeps it from the browser.
  description: string;
};

export function momaConfigured() { return !!process.env.MOMA_API_TOKEN; }

type RawObject = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

function normalize(raw: RawObject): MomaCandidate | null {
  if (!raw || typeof raw !== "object") return null; // one malformed entry shouldn't empty the whole search
  const objectNumber = text(raw.objectNumber);
  const title = text(raw.title);
  // Number(null) and Number("") are 0, so require a positive integer rather than any finite number.
  const objectID = typeof raw.objectID === "number" || typeof raw.objectID === "string" ? Number(raw.objectID) : NaN;
  if (!objectNumber || !title || !Number.isInteger(objectID) || objectID <= 0) return null;
  const date = text(raw.dated) || text(raw.displayDate);
  const medium = text(raw.medium);
  const classification = text(raw.classification);
  return {
    objectNumber,
    title,
    artist: text(raw.displayName),
    date,
    medium,
    classification,
    creditLine: text(raw.creditLine),
    onView: Number(raw.onView) === 1,
    // fullImage points at a host that doesn't resolve publicly; the API-hosted thumbnail does.
    thumbnail: momaImage(raw.thumbnail),
    url: `https://www.moma.org/collection/works/${objectID}`,
    kind: workKind({ classification, medium, department: text(raw.department) }),
    year: workYear(raw.dateBegin, date),
    // Plain text only: tags dropped, whitespace collapsed, a few sentences at most.
    description: text(raw.description).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300),
  };
}

// Probed November 30, 2026: only searchtype=title succeeds; keyword/artist/medium/all return 500.
// Results are ranked so works with an image and an on-view listing come first; among equals, a whole-word
// title match, then a work of our time (lib/moma-media.ts).
export async function searchCollection(term: string, limit = 40): Promise<MomaCandidate[]> {
  const token = process.env.MOMA_API_TOKEN;
  if (!token) return [];
  const url = new URL("https://api.moma.org/api/objects");
  url.searchParams.set("token", token);
  url.searchParams.set("searchtype", "title");
  url.searchParams.set("search", term);
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
    if (!response.ok) return [];
    const body = await response.json() as { objects?: RawObject[] };
    const word = new RegExp(`\\b${term.replace(/[^a-z' -]/gi, "")}`, "i");
    const score = (work: MomaCandidate) => (work.thumbnail ? 4 : 0) + (work.onView ? 2 : 0) + (word.test(work.title) ? 1 : 0) + (ofOurTime(work.year) ? 0.5 : 0);
    return (body.objects ?? []).map(normalize).filter((item): item is MomaCandidate => !!item)
      .sort((a, b) => score(b) - score(a)).slice(0, limit);
  } catch {
    return [];
  }
}
