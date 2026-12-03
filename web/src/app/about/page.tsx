import type { Metadata } from "next";
import Link from "next/link";
import { hostedLiveTableUrl, staticDemo } from "../../lib/static-demo";
import { ABOUT_PEOPLE, ABOUT_VIDEO_POSTER, ABOUT_VIDEO_SRC } from "./about-config";
import { LaidStage, Piece, PieceViewer } from "./piece-viewer";
import { art, withBase, type Slot } from "./pieces";
import "./about.css";

export const metadata: Metadata = {
  title: "About",
  description: "Alfonssette's coloured-pencil drawings for Our Table, and what the table is.",
};

// A side page about the art of Our Table, not part of the table's flow. Every drawing is Alfonssette's
// (web/public/table); tap one to see it larger. The prose comes from the project's own documents
// (README, planning/02-thesis.md, credits). The film and the two people's lines are in about-config.ts.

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
        <h1>The art of Our Table</h1>
        <p className="about-byline">Drawings by <span className="about-coral">Alfonssette</span>, built by <span className="about-cobalt">Parth</span></p>
        <p className="about-hint">Every piece here is one of Alfonssette&apos;s coloured-pencil drawings. Tap any of them to see it closer.</p>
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
          <h2 id="about-what">What Our Table is</h2>
          <p>Our Table is a dinner table on a screen. Two strangers sit at it and answer questions written on post-it notes: what they ate today, a meal that reminds them of someone, something good that happened recently, and one detail from the other person&apos;s story that stayed with them.</p>
          <p>Claude listens to both meal memories and paints one shared dish from them, keeping each person&apos;s foods in their own words. The plate is matched with a work from MoMA&apos;s collection, and the two of them name the dish together.</p>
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
            <Piece id="plate-a-white" /><Piece id="plate-a-colour" />
            <p>Seat A, white, then in colour</p>
          </div>
          <div className="about-plate-shared">
            <div className="about-plate-pair">
              <Piece id="shared-plate" /><Piece id="shared-dish" />
            </div>
            <Piece id="name-line" className="about-name-line" />
            <p>The shared plate, empty, then painted</p>
          </div>
          <div className="about-plate-pair about-plate-pair-b">
            <Piece id="plate-b-white" /><Piece id="plate-b-colour" />
            <p>Seat B, white, then in colour</p>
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
          <div className="about-person about-person-a">
            <h3>Alfonssette</h3>
            <p className="about-role">Illustrator. Drew every piece on this page.</p>
            <PersonLine who="alfonssette" />
          </div>
          <div className="about-person about-person-b">
            <h3>Parth</h3>
            <p className="about-role">Builder. Made the table work.</p>
            <PersonLine who="parth" />
          </div>
        </div>
        <p className="about-aside">Our Table is by Parth and Alfonssette for the MoMA × Anthropic Creative Sprint, responding to the prompt Create Connections.</p>
      </section>

      <nav className="about-links" aria-label="More of Our Table">
        {tableHref && (tableHref.startsWith("http")
          ? <a href={tableHref}>Sit at the table</a>
          : <Link href={tableHref}>Sit at the table</Link>)}
        <Link href="/replay">Watch the replay</Link>
        <Link href="/credits">Credits</Link>
      </nav>
    </article>
  </PieceViewer>;
}
