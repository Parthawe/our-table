import Link from "next/link";
import { PageHeading } from "../components/page-heading";
import { hostedLiveTableUrl, repoUrl, staticDemo } from "../lib/static-demo";

// The table is the experience. The home page offers it and its sample, nothing else.
// /operator (removing saved plates) still exists for the team but isn't offered here.
const cards = [
  ...(!staticDemo ? [{ href: "/table-mode", title: "Sit at the table", description: "The live corner table. Two people, one at each edge, share a meal memory and what stayed with them; Claude paints one dish inside both plates." }] :
    hostedLiveTableUrl ? [{ href: hostedLiveTableUrl, title: "Sit at the live table", description: "The live corner table online. Ask Parth or Alfonssette for the passcode." }] : []),
  { href: staticDemo ? "/replay" : "/table-mode?replay=1", title: "Watch a sample at the table", description: "The same corner table, playing one test encounter from start to finish. Nothing is sent or saved." },
];

export default function Home() {
  return (
    <>
      <PageHeading eyebrow="Our Table" title="Two strangers, one shared plate">
        {staticDemo && !hostedLiveTableUrl && <p>The live table runs on the installation computer. This public copy plays a test encounter. <a href={repoUrl}>Source on GitHub</a>.</p>}
      </PageHeading>
      <ul className="home-cards">
        {cards.map((card) => <li key={card.href}>
          <Link className="home-card" href={card.href} prefetch={!card.href.startsWith("http")}>
            <span className="home-card-title">{card.title}</span>
            <span className="home-card-text">{card.description}</span>
          </Link>
        </li>)}
      </ul>
    </>
  );
}
