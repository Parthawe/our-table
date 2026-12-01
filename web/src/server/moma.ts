// MoMA Collection API (https://api.moma.org/Help). The token is a query parameter,
// so request URLs are never logged or returned to the browser.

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
};

export function momaConfigured() { return !!process.env.MOMA_API_TOKEN; }

type RawObject = Record<string, unknown>;
const text = (value: unknown) => typeof value === "string" ? value.trim() : "";

function safeThumbnail(value: unknown): string | null {
  try {
    const url = new URL(text(value));
    if (url.protocol !== "https:" || url.hostname !== "api.moma.org" || url.port || url.username || url.password) return null;
    // API responses must not pass query credentials or fragments to a browser.
    url.search = "";
    url.hash = "";
    return url.href;
  } catch { return null; }
}

function normalize(raw: RawObject): MomaCandidate | null {
  if (!raw || typeof raw !== "object") return null; // one malformed entry shouldn't empty the whole search
  const objectNumber = text(raw.objectNumber);
  const title = text(raw.title);
  // Number(null) and Number("") are 0, so require a positive integer rather than any finite number.
  const objectID = typeof raw.objectID === "number" || typeof raw.objectID === "string" ? Number(raw.objectID) : NaN;
  if (!objectNumber || !title || !Number.isInteger(objectID) || objectID <= 0) return null;
  // fullImage points at a host that doesn't resolve publicly; the API-hosted thumbnail does.
  return {
    objectNumber,
    title,
    artist: text(raw.displayName),
    date: text(raw.dated) || text(raw.displayDate),
    medium: text(raw.medium),
    classification: text(raw.classification),
    creditLine: text(raw.creditLine),
    onView: Number(raw.onView) === 1,
    thumbnail: safeThumbnail(raw.thumbnail),
    url: `https://www.moma.org/collection/works/${objectID}`,
  };
}

// Probed November 30, 2026: only searchtype=title succeeds; keyword/artist/medium/all return 500.
// Results are ranked so works with an image and an on-view listing come first.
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
    const score = (work: MomaCandidate) => (work.thumbnail ? 4 : 0) + (work.onView ? 2 : 0) + (word.test(work.title) ? 1 : 0);
    return (body.objects ?? []).map(normalize).filter((item): item is MomaCandidate => !!item)
      .sort((a, b) => score(b) - score(a)).slice(0, limit);
  } catch {
    return [];
  }
}
