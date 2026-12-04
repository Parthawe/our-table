import Link from "next/link";
import { HomeSetting } from "../components/home-setting";
import { tableArt } from "../components/facing-setting";
import { hostedLiveTableUrl, staticDemo } from "../lib/static-demo";

// The table is the experience. The home page offers it and its sample, nothing else.
// /operator (removing saved plates) still exists for the team but isn't offered here.
const cards = [
  ...(!staticDemo ? [{ href: "/table-mode", title: "Sit at the table", text: "Two people, face to face. Claude paints the dish you share." }] :
    hostedLiveTableUrl ? [{ href: hostedLiveTableUrl, title: "Sit at the live table", text: "Two people, face to face, on the live site. Claude paints the dish you share." }] : []),
  { href: staticDemo ? "/replay" : "/table-mode?replay=1", title: "Watch a sample", text: "One test encounter at the table, start to finish. Nothing is sent or saved." },
];

export default function Home() {
  return <div className="home">
    <HomeSetting />
    <h1 className="home-title">Said Over Dinner</h1>
    <p className="home-line">Two strangers, one shared plate.</p>
    <ul className={cards.length === 1 ? "home-choices single" : "home-choices"}>
      {cards.map((card) => <li key={card.href}>
        <Link className="home-choice" href={card.href} prefetch={!card.href.startsWith("http")}>
          {/* Build board v44 §1.5: the paper is Alfonssette's note, an <img> at its own proportions. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- a fixed drawing under the words */}
          <img className="note-paper home-choice-paper" src={tableArt("ot_note_seatA_0-instruction")} alt="" draggable={false} />
          <span className="home-choice-words">
            <span className="home-choice-title">{card.title}</span>
            <span className="home-choice-text">{card.text}</span>
          </span>
        </Link>
      </li>)}
    </ul>
    <Link className="home-about" href="/about">About the art</Link>
  </div>;
}
