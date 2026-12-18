import type { Composition, LiveStatus, SavedPlate, StoryLayer } from "./live-types.ts";
import type { Listening, TableWords } from "./table-words-types.ts";

// Everything the live encounter asks of the outside world, in one place. The live table uses the
// local server's routes; the demo replay (?replay=1) swaps in authored fixtures that make no requests.

export type ComposeRequest = { requestId: string; mealA: string; mealB: string };
// Storyboard v3: the symbols and cue as a spoken question ends, and the table's lines once the dish is out.
export type ListenRequest = { requestId: string; note: "q2" | "q3"; textA: string; textB: string };
export type WordsRequest = {
  requestId: string; mealA: string; mealB: string; newsA: string; newsB: string; listeningA: string; listeningB: string;
  components: { id: string; label: string; source_slot: "A" | "B" }[];
};
export type StoryRequest = {
  requestId: string; mealA: string; mealB: string; listeningA: string; listeningB: string;
  components: { id: string; label: string; source_slot: "A" | "B" }[];
};
// The server rebuilds the saved record from an allowlist; quotation traces arrive with their text blanked.
export type SaveRequest = { contributionId: string; agreement: "both_seats"; saveTicket?: string; plate: Omit<SavedPlate, "id" | "saved_at" | "consent" | "traces"> & { traces: StoryLayer["traces"] } };

export type TableBackend = {
  kind: "live" | "replay";
  status(): Promise<LiveStatus | null>;
  compose(body: ComposeRequest): Promise<Composition>;
  story(body: StoryRequest): Promise<StoryLayer>;
  listen(body: ListenRequest): Promise<Listening>;
  words(body: WordsRequest): Promise<TableWords>;
  savePlate(body: SaveRequest): Promise<{ plate: SavedPlate }>;
  listPlates(): Promise<SavedPlate[]>;
  // After both agree: store the dish image and get the phone link and its QR code. The replay keeps nothing.
  // The online copy keeps only the image and the dish's name (`name`), for seven days.
  keep(body: { plateId: string; png: string; name?: string }): Promise<Keepsake | null>;
};
export type Keepsake = { url: string; qr: { size: number; d: string } };

async function post<T>(url: string, body: unknown): Promise<T> {
  // A dropped connection reads "Failed to fetch" (or "Load failed" on an iPhone); say what happened instead.
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
    .catch(() => { throw Object.assign(new Error("The table couldn't be reached. Check the connection and try again."), { status: 0 }); });
  // A server waking up or restarting can answer with an error page instead of JSON.
  const json = await response.json().catch(() => ({ error: "The table didn't answer properly. Try again in a moment." }));
  // The status travels with the error, so a caller can retry only what might work a second time.
  if (!response.ok) throw Object.assign(new Error(json.error ?? "The request failed."), { status: response.status });
  return json as T;
}

export const liveBackend: TableBackend = {
  kind: "live",
  status: () => fetch("/api/live/status", { cache: "no-store" }).then((r) => r.json()).then((data) => data.error ? null : data as LiveStatus),
  compose: (body) => post<Composition>("/api/live/compose", body),
  story: (body) => post<StoryLayer>("/api/live/story", body),
  listen: (body) => post<Listening>("/api/live/listen", body),
  words: (body) => post<TableWords>("/api/live/words", body),
  savePlate: (body) => post<{ plate: SavedPlate }>("/api/live/plates", body),
  listPlates: async () => {
    const response = await fetch("/api/live/plates", { cache: "no-store" }).catch(() => { throw new Error("The local server couldn't be reached."); });
    const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
    if (!response.ok) throw new Error(json.error ?? "The plates couldn't be loaded.");
    return json.plates as SavedPlate[];
  },
  keep: (body) => post<Keepsake>("/api/live/plates/keep", body),
};
