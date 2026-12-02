"use client";

import { useEffect, useState } from "react";
import { LivePlate } from "./live-plate";
import type { SavedPlate } from "../lib/live-types";

// Operator removal of plates pairs left on the table. Local only: the route refuses other hosts and sites.
export function SavedPlatesAdmin() {
  const [plates, setPlates] = useState<SavedPlate[] | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    fetch("/api/live/plates", { cache: "no-store" }).then(async (response) => {
      const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
      if (!current) return;
      if (response.ok) { setPlates(json.plates); setError(""); } else setError(json.error ?? "The plates couldn't be loaded.");
    }).catch(() => { if (current) setError("The local server couldn't be reached."); });
    return () => { current = false; };
  }, [attempt]);

  const remove = async (id: string) => {
    setConfirming(null);
    const response = await fetch("/api/live/plates", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, operator: "remove-plate" }) });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) setError(json.error ?? "The plate couldn't be removed.");
    setAttempt((n) => n + 1);
  };

  return <section className="plain-section" aria-labelledby="saved-plates">
    <h2 id="saved-plates">Plates on the table</h2>
    <p className="supporting-copy">Pairs who both chose &ldquo;Both of us agree&rdquo;, newest first. Stored only in <code>web/.data/plates.json</code> on this computer. Removing a plate deletes it from that file and from earlier-plate browsing.</p>
    {error && <p role="alert">{error}</p>}
    {plates === null && !error && <p className="supporting-copy" role="status">Loading…</p>}
    {plates?.length === 0 && <p>No pair has left a plate yet.</p>}
    <ul className="route-list">
      {plates?.map((plate) => <li key={plate.id} className="saved-plate-row">
        <span className="return-thumbnail"><LivePlate shapes={plate.shapes} label="" /></span>
        <div>
          <strong>{plate.name ? `${plate.name}: ` : ""}{plate.components.map((item) => item.label).join(" · ")}</strong>
          <p>Saved {new Date(plate.saved_at).toLocaleString()} · <code>{plate.id}</code></p>
          {confirming === plate.id ? <div className="action-row" role="group" aria-label="Confirm removal">
            <span>Remove this plate? This can&apos;t be undone.</span>
            <button className="secondary-button" onClick={() => setConfirming(null)}>Keep it</button>
            <button className="secondary-button" onClick={() => remove(plate.id)}>Remove plate</button>
          </div> : <button className="quiet-button" onClick={() => setConfirming(plate.id)}>Remove…</button>}
        </div>
      </li>)}
    </ul>
  </section>;
}
