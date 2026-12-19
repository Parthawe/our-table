"use client";

import "./captions.css";
import type { Slot } from "../lib/live-types";
import { CAPTION_LANGS, LANGS, type CaptionLang, type SeatChoice } from "../lib/captions";

// Scene 00 of the team's build board: each person gets their own consent card, facing them, with
// their own Allow button and their own language. The table starts once both have chosen. Each card
// sits in a half laid out like the table's own halves (top half turned to face the top seat; on a wide
// screen the whole table is turned, so the cards face the left and right ends).

const QUESTION = "Use your microphone? Your browser turns what you say into text, and Claude reads it to make your dish. Nothing is kept unless you both choose.";
// Firefox and many in-app browsers (opened from a social app's link) have no speech recognition. The
// microphone would open and then hear nothing, so the card says so and the meals are typed instead.
const NO_EARS = "This browser can't turn speech into text, so the table won't hear you. You'll each type your meal before the plate. To be heard, use Chrome or Safari.";

export function SeatConsent({ seats, opening, hears = true, onLang, onChoose }: {
  seats: Record<Slot, SeatChoice>; opening: boolean; hears?: boolean;
  onLang: (seat: Slot, lang: CaptionLang) => void; onChoose: (seat: Slot, mic: "allow" | "skip") => void;
}) {
  return <div className="seat-consent" role="dialog" aria-modal="true" aria-label="Microphone and language">
    {(["A", "B"] as const).map((seat) => {
      const choice = seats[seat];
      const other = seats[seat === "A" ? "B" : "A"];
      const id = `consent-${seat.toLowerCase()}`;
      return <div key={seat} className={`consent-half for-${seat.toLowerCase()}`}>
        <section className={`consent-card${choice.mic ? " is-chosen" : ""}`} aria-labelledby={`${id}-question`}>
          <p className="consent-question" id={`${id}-question`}>{hears ? QUESTION : NO_EARS}</p>
          <fieldset className="consent-langs" disabled={!!choice.mic}>
            <legend>Your language. What the other person says appears by your plate in it.</legend>
            {CAPTION_LANGS.map((lang) => <label key={lang} className={`consent-lang${choice.lang === lang ? " is-on" : ""}`}>
              <input type="radio" name={`${id}-lang`} value={lang} checked={choice.lang === lang} onChange={() => onLang(seat, lang)} />
              <span className="lang-own" lang={lang}>{LANGS[lang].own}</span>
              {LANGS[lang].own !== LANGS[lang].english && <span className="lang-english">{LANGS[lang].english}</span>}
            </label>)}
          </fieldset>
          {choice.mic
            ? <p className="consent-waiting" role="status">{opening ? "Opening the microphone…" : other.mic ? "Starting…" : "Waiting for the other"}</p>
            : hears ? <div className="consent-actions">
              <button type="button" className="consent-allow" onClick={() => onChoose(seat, "allow")}>Allow</button>
              <button type="button" className="consent-skip" onClick={() => onChoose(seat, "skip")}>Continue without it</button>
            </div> : <div className="consent-actions">
              <button type="button" className="consent-allow" onClick={() => onChoose(seat, "skip")}>Sit down</button>
            </div>}
        </section>
      </div>;
    })}
  </div>;
}

// Online, when the table can't paint (its Claude budget is used up, or Claude is off), each person is
// told before they start, in the same card, and pointed to the sample instead of answering for nothing.
export function TableResting() {
  return <div className="seat-consent" role="dialog" aria-modal="true" aria-label="The table is resting">
    {(["A", "B"] as const).map((seat) => <div key={seat} className={`consent-half for-${seat.toLowerCase()}`}>
      <section className="consent-card">
        <p className="consent-question">The table has painted all the plates it can for now.</p>
        <div className="consent-actions"><a className="consent-allow" href="/table-mode?replay=1">Watch the sample</a></div>
      </section>
    </div>)}
  </div>;
}
