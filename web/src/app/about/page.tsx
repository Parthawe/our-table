import type { Metadata } from "next";
import Link from "next/link";
import { hostedLiveTableUrl, staticDemo } from "../../lib/static-demo";
import { ABOUT_PEOPLE, ABOUT_VIDEO_POSTER, ABOUT_VIDEO_SRC } from "./about-config";
import { LaidStage, Piece, PieceViewer } from "./piece-viewer";
import { art, withBase, type Slot } from "./pieces";
import "./about.css";

export const metadata: Metadata = {
  title: "About",
  description: "The art of Said Over Dinner, generated with AI from public-domain references, in a gouache, coloured-pencil and marker look, and what the table is.",
};

// A side page about the art of Said Over Dinner, not part of the table's flow. Every piece is AI-generated art
// from public-domain references (web/public/table); tap one to see it larger. The prose comes from the project's own documents
// (README, planning/02-thesis.md, credits). The film and the two people's lines are in about-config.ts.

// A link written on one of the table's post-its: the art as an <img> at its own proportions
// (build board v44 §1.5), the words on it.
function Paper({ file, children }: { file: string; children: React.ReactNode }) {
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element -- a fixed drawing under the words */}
    <img className="note-paper" src={art(file)} alt="" draggable={false} />
    <span className="about-link-words">{children}</span>
  </>;
}

// One seat's place setting, laid piece by piece in the table's own layout (facing-table.css).
function SeatSetting({ slot }: { slot: Slot }) {
  const s = slot.toLowerCase();
  return <figure className={`about-seat about-seat-${s}`}>
    <LaidStage>
      <Piece id={`placemat-${s}`} className="ap-placemat" i={0} eager />
      <Piece id={`glow-${s}`} className="ap-glow" i={1} eager />
      <Piece id={`plate-${s}-colour`} className="ap-plate" i={2} eager />
      <Piece id={slot === "A" ? "napkin-green" : "napkin-yellow"} className="ap-napkin" i={3} eager />
      <Piece id={`fork-${s}`} className="ap-fork" i={4} eager />
      <Piece id={`knife-${s}`} className="ap-knife" i={5} eager />
      <Piece id={`cup-${s}`} className="ap-cup" i={6} eager />
    </LaidStage>
    <figcaption>Seat {slot} · {slot === "A" ? "warm" : "cool"}</figcaption>
  </figure>;
}

// A seat's six post-its, fanned out, with its arrow after the first.
function NoteFan({ slot }: { slot: Slot }) {
  const s = slot.toLowerCase();
  const keys = ["intro", "q1", "q2", "q3", "q4", "q5"];
  return <div className={`about-fan about-fan-${s}`}>
    <p className="about-fan-name">Seat {slot}&apos;s notes</p>
    <ul>
      {keys.map((key, i) => <li key={key} style={{ "--n": i } as React.CSSProperties}>
        <Piece id={`note-${s}-${key}`} />
        {key === "intro" && <Piece id={`arrow-${s}`} className="about-fan-arrow" />}
      </li>)}
    </ul>
  </div>;
}

function Film() {
  const src = ABOUT_VIDEO_SRC.trim();
  if (src) return <video className="about-video" controls playsInline preload="metadata" poster={withBase(ABOUT_VIDEO_POSTER)} src={withBase(src)}>
    Your browser can&apos;t play this film.
  </video>;
  // No film yet: the painted dish in a brown frame, and one line.
  return <div className="about-film-card">
    <div className="about-film-frame" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn placeholder */}
      <img className="about-film-dish" src={art("ot_shared_dish-on-plate")} alt="" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn placeholder */}
      <img className="about-film-border" src={art("ot_shared_frame-horizontal_brown")} alt="" draggable={false} />
    </div>
    <p>A film of the table is coming.</p>
  </div>;
}

function PersonLine({ who }: { who: keyof typeof ABOUT_PEOPLE }) {
  const line = ABOUT_PEOPLE[who].trim();
  if (line) return <p>{line}</p>;
  if (process.env.NODE_ENV === "production") return null;
  return <p className="about-placeholder">Placeholder, not shown on the live site: a line about {who === "parth" ? "Parth" : "Alfonssette"}, in their words (about-config.ts).</p>;
}

export default function AboutPage() {
  const tableHref = staticDemo ? hostedLiveTableUrl : "/table-mode";
  return <PieceViewer>
    <article className="about-page">
      <header className="about-head">
        <h1>The art of Said Over Dinner</h1>
        <p className="about-byline">Built by <span className="about-cobalt">Alfonssette</span> and <span className="about-coral">Parth</span></p>
        <p className="about-hint">Every piece of the table was generated with AI from public-domain references, in a gouache, coloured-pencil and marker look. Tap any of them to see it closer.</p>
      </header>

      <section className="about-section" aria-labelledby="about-table">
        <h2 id="about-table">Two places at the table</h2>
        <div className="about-seats">
          <SeatSetting slot="A" />
          <SeatSetting slot="B" />
        </div>
        <p className="about-aside">One seat is warm, the other cool. The napkins are swapped on purpose: the green one on the warm mat, the yellow one on the cool mat.</p>
      </section>

      <section className="about-section about-what" aria-labelledby="about-what">
        <div className="about-what-text">
          <h2 id="about-what">What Said Over Dinner is</h2>
          <p>Said Over Dinner is a dinner table on a screen. Two people sit at it and answer questions written on post-it notes: what they ate today, a meal that reminds them of someone, something good that happened recently, and one detail from the other person&apos;s story that stayed with them.</p>
          <p>Claude listens to both meal memories and paints one shared dish from them, keeping each person&apos;s foods in their own words. The plate is named from what the two of them said and matched with a work from MoMA&apos;s collection.</p>
          <p>A meal memory can give two people a concrete way into a personal conversation. Asking each person to reflect on the other&apos;s story may make listening visible. A shared plate can hold both memories while keeping their differences.</p>
        </div>
        <Piece id="shared-dish" className="about-what-dish" />
      </section>

      <section className="about-section" aria-labelledby="about-notes">
        <h2 id="about-notes">The questions, on post-its</h2>
        <NoteFan slot="A" />
        <NoteFan slot="B" />
      </section>

      <section className="about-section" aria-labelledby="about-plates">
        <h2 id="about-plates">Two plates, then one</h2>
        <div className="about-plates">
          <div className="about-plate-pair about-plate-pair-a">
            <Piece id="plate-a-colour" />
            <p>Seat A&apos;s plate</p>
          </div>
          <div className="about-plate-shared">
            <div className="about-plate-pair">
              <Piece id="shared-plate" /><Piece id="shared-dish" />
            </div>
            <Piece id="name-line" className="about-name-line" />
            <p>The shared plate, empty, then painted</p>
          </div>
          <div className="about-plate-pair about-plate-pair-b">
            <Piece id="plate-b-colour" />
            <p>Seat B&apos;s plate</p>
          </div>
        </div>
      </section>

      <section className="about-section" aria-labelledby="about-frames">
        <h2 id="about-frames">Frames for a MoMA work</h2>
        <div className="about-frames">
          <Piece id="frame-h-brown" /><Piece id="frame-v-brown" /><Piece id="frame-h-bronze" /><Piece id="frame-v-bronze" />
        </div>
      </section>

      <section className="about-section about-film" aria-labelledby="about-film">
        <h2 id="about-film">The film</h2>
        <Film />
      </section>

      <section className="about-section" aria-labelledby="about-who">
        <h2 id="about-who">Who made it</h2>
        <div className="about-people">
          <div className="about-person about-person-b">
            <h3>Alfonssette</h3>
            <PersonLine who="alfonssette" />
          </div>
          <div className="about-person about-person-a">
            <h3>Parth</h3>
            <PersonLine who="parth" />
          </div>
        </div>
        <p className="about-aside">Said Over Dinner is built by Alfonssette and Parth for the MoMA × Anthropic Creative Sprint, responding to the prompt Create Connections.</p>
      </section>

      <nav className="about-links" aria-label="More of Said Over Dinner">
        {tableHref && (tableHref.startsWith("http")
          ? <a href={tableHref}><Paper file="ot_note_seatA_2-q2">Sit at the table</Paper></a>
          : <Link href={tableHref}><Paper file="ot_note_seatA_2-q2">Sit at the table</Paper></Link>)}
        <Link href="/replay"><Paper file="ot_note_seatB_2-q2">Watch the replay</Paper></Link>
        <Link href="/credits"><Paper file="ot_note_seatA_4-q4">Credits</Paper></Link>
      </nav>
    </article>
  </PieceViewer>;
}
