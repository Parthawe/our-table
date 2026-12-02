"use client";

import { useEffect, useState } from "react";
import { MANNERS_KEY, type MannersEntry, type MannersKind } from "../lib/table-manners";

// The hidden cards the table has shown, read from this computer's browser storage (the table writes
// them; nothing goes to a server). Only the kind of card and the time: no words, seats or names.
const label: Record<MannersKind, string> = {
  over: "Talking over each other",
  unkind: "Unkind words",
  quiet: "One person quiet",
  name: "Unkind dish name",
};

const read = (): MannersEntry[] => {
  try { return JSON.parse(window.localStorage.getItem(MANNERS_KEY) ?? "[]"); } catch { return []; }
};

export function MannersLog() {
  const [entries, setEntries] = useState<MannersEntry[] | null>(null);
  useEffect(() => {
    const load = () => setEntries(read());
    load();
    // The table runs in another tab on the same computer; its writes arrive as storage events.
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);
  const clear = () => { try { window.localStorage.removeItem(MANNERS_KEY); } catch { /* blocked */ } setEntries([]); };

  const today = new Date().toDateString();
  const todays = (entries ?? []).filter((entry) => new Date(entry.at).toDateString() === today);
  return <section className="plain-section" aria-labelledby="manners-log">
    <h2 id="manners-log">Hidden cards</h2>
    <p className="supporting-copy">Cards the table raised when a pair needed a word: talking over each other for a while, words aimed at the other person, one person silent long after the other started, or an unkind dish name. Kept in this browser only, with the kind and time and nothing said.</p>
    {entries === null ? <p className="supporting-copy" role="status">Loading…</p> : !todays.length ? <p>None today.</p> : <ul className="route-list">
      {todays.slice().reverse().map((entry) => <li key={entry.at + entry.kind}>{label[entry.kind]} · {new Date(entry.at).toLocaleTimeString()}</li>)}
    </ul>}
    {!!entries?.length && <button className="quiet-button" onClick={clear}>Clear the record</button>}
  </section>;
}
