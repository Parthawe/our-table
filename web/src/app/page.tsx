import Link from "next/link";
import { PageHeading } from "../components/page-heading";
import { repoUrl, staticDemo } from "../lib/static-demo";

const routes = [
  { href: "/replay", title: "Watch the table", description: "A full encounter at the corner table, replayed from an authored test: two meal memories, the dish painted inside both plates, the rims that change, and earlier dishes brought across the table. Nothing is sent or saved." },
  { href: "/live", title: "Start a live typed encounter", description: "Type two meal memories and two listening responses. Claude draws one shared plate and writes the listening layer; after naming, find related works in MoMA's collection." },
  { href: "/table", title: "Start the sample encounter", description: "Replay two meal memories, listen, name a plate on paper, and meet a fictional earlier pair." },
  { href: "/plate/demo", title: "Stored fish/Maggi sample preview", description: "See the authored illustration and public paraphrases from the supplied fish/Maggi planning summaries." },
  { href: "/operator", title: "Operator shell", description: "Read the current local capabilities and the work still to connect." },
] as const;
// The GitHub Pages copy has no server, so only the stored sample routes exist there.
const shown = staticDemo ? routes.filter((route) => route.href === "/replay" || route.href === "/table" || route.href === "/plate/demo") : routes;

export default function Home() {
  return (
    <>
      <PageHeading eyebrow={staticDemo ? "Public sample" : "Local foundation"} title="A place to begin">
        <p>Our Table brings two meal memories into one shared illustrated plate. Try the local encounter with stored, labeled examples.</p>
        {staticDemo && <p>These public pages replay authored test encounters. The live table, where Claude listens to two people and draws their shared dish, runs only on the installation computer. <a href={repoUrl}>Source on GitHub</a>.</p>}
      </PageHeading>
      <ul className="route-list">
        {shown.map((route) => (
          <li key={route.href}>
            <Link href={route.href}>{route.title}<span aria-hidden="true"> →</span></Link>
            <p>{route.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
