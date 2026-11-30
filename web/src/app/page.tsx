import Link from "next/link";
import { PageHeading } from "../components/page-heading";

const routes = [
  { href: "/live", title: "Start a live typed encounter", description: "Type two meal memories and two listening responses. Claude draws one shared plate and writes the listening layer; after naming, find related works in MoMA's collection." },
  { href: "/table", title: "Start the sample encounter", description: "Replay two meal memories, listen, name a plate on paper, and meet a fictional earlier pair." },
  { href: "/plate/demo", title: "Stored fish/Maggi sample preview", description: "See the authored illustration and public paraphrases from the supplied fish/Maggi planning summaries." },
  { href: "/operator", title: "Operator shell", description: "Read the current local capabilities and the work still to connect." },
] as const;

export default function Home() {
  return (
    <>
      <PageHeading eyebrow="Local foundation" title="A place to begin">
        <p>Our Table brings two meal memories into one shared illustrated plate. Try the local encounter with stored, labeled examples.</p>
      </PageHeading>
      <ul className="route-list">
        {routes.map((route) => (
          <li key={route.href}>
            <Link href={route.href}>{route.title}<span aria-hidden="true"> →</span></Link>
            <p>{route.description}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
