"use client";

import { useEffect, useRef, useState } from "react";
import type { CollectionResult, CollectionSearch, MomaSnapshot } from "../lib/live-types";

type Props = {
  searches: CollectionSearch[];
  components: { id: string; label: string }[];
  combination: string;
  thumbnail: React.ReactNode;
  onBack: () => void;
  // Static copy only: show these stored results instead of calling the server.
  snapshot?: MomaSnapshot;
};

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// "2026-11-30" → "November 30, 2026", without a time zone shifting the day.
const capturedDate = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return `${months[m - 1]} ${d}, ${y}`; };

const newId = () => `moma-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// Works from MoMA's collection that share a food with the plate. One note at a time, beside the list.
export function MomaShelf({ searches, components, combination, thumbnail, onBack, snapshot }: Props) {
  const [result, setResult] = useState<{ state: "pending" | "ready" | "error"; data?: CollectionResult; error?: string }>(snapshot ? { state: "ready", data: snapshot } : { state: "pending" });
  const [selected, setSelected] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const noteHeading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const request = useRef({ key: "", id: newId() });

  const searchKey = JSON.stringify([searches, attempt]);
  useEffect(() => {
    if (snapshot) return;
    if (request.current.key !== searchKey) request.current = { key: searchKey, id: newId() };
    let current = true;
    fetch("/api/live/moma", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ requestId: request.current.id, searches, components, combination }),
    }).then(async (response) => {
      const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
      if (!current) return;
      if (!response.ok) setResult({ state: "error", error: json.error ?? "The search failed." });
      else setResult({ state: "ready", data: json });
    }).catch(() => { if (current) setResult({ state: "error", error: "The local server couldn't be reached." }); });
    return () => { current = false; };
    // searchKey covers searches and retries; components and combination travel with them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey]);

  useEffect(() => { if (selected) noteHeading.current?.focus({ preventScroll: true }); }, [selected]);
  const close = () => { setSelected(null); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); };
  const work = result.data?.works.find((item) => item.objectNumber === selected) ?? null;
  const terms = searches.map((search) => search.term).join(", ");

  return <div onKeyDown={(event) => { if (event.key === "Escape" && selected) { event.preventDefault(); close(); } }}>
    <p className="supporting-copy moma-source" role="status">
      {snapshot ? `Collection results captured on ${capturedDate(snapshot.captured_on)} from the MoMA Collection API. ${snapshot.matcher === "claude" ?
          "Claude chose these from MoMA catalogue entries. Its reasons are interpretation, not curatorial statements." :
          `Plain title matches for ${terms}; no AI was used to choose them.`}` :
        result.state === "pending" ? `Searching MoMA's collection titles for ${terms}…` :
        result.data?.matcher === "claude" ? "Claude chose these from MoMA catalogue entries. Its reasons are interpretation, not curatorial statements." :
        result.state === "ready" ? `Plain title matches for ${terms}, from the MoMA Collection API. No AI was used to choose them.` : ""}
    </p>
    {result.data?.fallback && result.data.fallback !== "stored" && <p className="supporting-copy">No title matched a food on your plate, so {result.data.fallback === "mood" ? "these were found by the feeling your stories share" : "these were found by broad words for a shared table"}.</p>}
    {result.data?.note && <p className="supporting-copy">{result.data.note}</p>}
    <div className="table-scene">
      <div className="moma-works">
        {result.state === "error" && <><p role="alert">{result.error}</p>
          <button className="secondary-button" onClick={() => { setResult({ state: "pending" }); setAttempt((n) => n + 1); }}>Try again</button></>}
        {result.state === "ready" && !result.data?.works.length && <p>No titles in MoMA&apos;s collection matched {terms}. Nothing was stretched to fit.</p>}
        {result.data?.works.map((item) => <button key={item.objectNumber} className="work-card" aria-pressed={selected === item.objectNumber}
          onClick={(event) => { opener.current = event.currentTarget; setSelected(item.objectNumber); }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- small thumbnails served by the MoMA API */}
          {item.thumbnail ? <img src={item.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="work-noimage">No image in the API</span>}
          <span><strong>{item.title}</strong><br />{[item.artist, item.date].filter(Boolean).join(", ")}<br /><span className="work-meta">{item.classification} · matched “{item.term}”</span></span>
        </button>)}
      </div>
      <section className="note-area" aria-label="Artwork note">
        {work ? <div className="open-note">
          <div className="note-toolbar"><p>MoMA Collection · {work.objectNumber}</p><button className="quiet-button" onClick={close}>Close</button></div>
          <h2 ref={noteHeading} tabIndex={-1}>{work.title}</h2>
          <p>{[work.artist, work.date].filter(Boolean).join(", ")}</p>
          {work.medium && <p className="supporting-copy">{work.medium}</p>}
          <section><h3>Why it&apos;s at your table</h3><p>{work.connection}</p></section>
          <p className="note-interpretation">{work.match === "claude" ? "Interpretation: Claude linked this work from its catalogue entry only." : work.match === "mood" ? "Linked by a feeling your stories share, not by a food. It says nothing about what the work shows or means." : "This is a title match only. It says nothing about what the work shows or means."}{work.onView && !snapshot ? " Listed as on view at MoMA." : ""}</p>
          {work.creditLine && <p className="supporting-copy">{work.creditLine}</p>}
          <p><a href={work.url} target="_blank" rel="noreferrer">See it on moma.org</a></p>
        </div> : <div className="note-invitation"><h2>Choose a work to see why it&apos;s here.</h2><p>{result.data?.works.length && result.data.works.every((item) => item.match === "mood") ? "Each one is set beside the feeling your two stories share." : "Each title shares a word with a food on your plate."}</p></div>}
      </section>
      <div className="result-actions"><div className="own-return">
        <span className="return-thumbnail">{thumbnail}</span>
        <button className="primary-button" onClick={onBack}>Back to our plate</button>
      </div></div>
    </div>
  </div>;
}
