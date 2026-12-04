// What kind of MoMA work an entry is, how recent it is, and which URLs from it may reach a browser.
// Shared by the server (moma.ts, live.ts) and the table (moma-more.tsx); nothing here fetches.
//
// MoMA's API (https://api.moma.org/Help) documents these object fields, and nothing else is read:
// classification, department, medium, dated, displayDate, dateBegin, thumbnail. It documents no
// audio, video or other media URL, so every work links to its moma.org page and nothing is played here.

// "Art of our time" for the first two works at the finish. Our threshold, not a MoMA category.
export const OUR_TIME_FROM = 1980;

// The kind of work in the word a visitor would use. Film, video, sound and performance come before
// the medium check: an animated film's medium can mention drawings.
const KINDS: Record<string, string> = {
  photograph: "photograph", print: "print", drawing: "drawing", painting: "painting", sculpture: "sculpture",
  film: "film", poster: "poster", video: "video", "illustrated book": "book", collage: "collage",
};
export function workKind(work: { classification: string; medium: string; department?: string }): string {
  const classification = work.classification.trim().toLowerCase();
  const medium = work.medium.trim().toLowerCase();
  const department = (work.department ?? "").trim().toLowerCase();
  if (/\bfilm\b/.test(classification)) return "film";
  if (/\bvideo\b/.test(classification) || (/\bmedia\b/.test(classification) && /\bvideo\b/.test(medium))) return "video";
  if (/\b(audio|sound)\b/.test(classification) || /^(audio|sound)\b/.test(medium)) return "sound work";
  if (/\bperformance\b/.test(classification)) return "performance";
  if (/\b(book|books|periodical)\b/.test(classification)) return "book";
  if (/\bdrawing\b/.test(medium)) return "drawing";
  if (KINDS[classification]) return KINDS[classification];
  if (/\bfilm\b/.test(department)) return "film";
  return "work";
}

// Works that unfold in time. The API gives no playable file for them, so they link out like the rest.
export const timeBased = (kind: string | undefined) => kind === "film" || kind === "video" || kind === "sound work" || kind === "performance";

// For mixing kinds: a film and a video are both moving pictures; a book is words and pictures.
export function kindGroup(kind: string): "moving" | "sound" | "words" | "picture" {
  if (kind === "film" || kind === "video" || kind === "performance") return "moving";
  if (kind === "sound work") return "sound";
  if (kind === "book") return "words";
  return "picture";
}

// dateBegin is documented as an integer; MoMA uses 0 when it has none. Otherwise the first year in the
// dated text ("c. 1998–2003" is 1998).
export function workYear(dateBegin: unknown, dated: string): number | null {
  const begin = typeof dateBegin === "number" || typeof dateBegin === "string" ? Number(dateBegin) : NaN;
  if (Number.isInteger(begin) && begin >= 1000 && begin <= 2100) return begin;
  const match = /\b(1[0-9]{3}|20[0-9]{2})\b/.exec(dated);
  return match ? Number(match[1]) : null;
}
export const ofOurTime = (year: number | null | undefined) => typeof year === "number" && year >= OUR_TIME_FROM;

// Up to two works of our time lead, the one with an image first so the main frame has a picture.
// Everything else keeps its order (closest link first).
export function finishOrder<T extends { year?: number | null; thumbnail: string | null }>(works: T[], lead = 2): T[] {
  const ours = works.filter((work) => ofOurTime(work.year)).sort((a, b) => Number(!!b.thumbnail) - Number(!!a.thumbnail)).slice(0, lead);
  return [...ours, ...works.filter((work) => !ours.includes(work))];
}

// Images only from api.moma.org over https, with no port, credentials, query or fragment.
// What a frame may show: an API image (momaImage), or moma.org's own media, which the replay's works
// use (replay-works.ts, taken from MoMA's collection pages). Anything from the API itself stays on
// api.moma.org.
export function momaDisplayImage(value: unknown): string | null {
  const api = momaImage(value);
  if (api || typeof value !== "string") return api;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.hostname !== "www.moma.org" || !url.pathname.startsWith("/media/") || url.port || url.username || url.password) return null;
    url.search = "";
    url.hash = "";
    return url.href;
  } catch { return null; }
}

export function momaImage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.hostname !== "api.moma.org" || url.port || url.username || url.password) return null;
    // API responses must not pass query credentials or fragments to a browser.
    url.search = "";
    url.hash = "";
    return url.href;
  } catch { return null; }
}

// A work's page is built from its numeric objectID; anything else is refused.
export function momaPage(value: unknown): string | null {
  return typeof value === "string" && /^https:\/\/www\.moma\.org\/collection\/works\/[1-9][0-9]{0,9}$/.test(value) ? value : null;
}
