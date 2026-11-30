import Link from "next/link";
import { PageHeading } from "../components/page-heading";

const routes = [
  { href: "/table", title: "Table shell", description: "The shared starting place for two people sitting side by side." },
  { href: "/plate/demo", title: "Sample plate shell", description: "A fictional composition and its two source stories, ready for later integration." },
  { href: "/operator", title: "Operator shell", description: "Read the current local capabilities and the work still to connect." },
] as const;

export default function Home() {
  return (
    <>
      <PageHeading eyebrow="Local foundation" title="A place to begin">
        <p>Our Table brings two meal memories into one shared illustrated plate. These pages establish the routes for the first prototype.</p>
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
