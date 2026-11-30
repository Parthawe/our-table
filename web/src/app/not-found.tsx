import Link from "next/link";
import { PageHeading } from "../components/page-heading";

export default function NotFound() {
  return (
    <>
      <PageHeading eyebrow="Local prototype" title="This page is not here">
        <p>Only the foundation routes are available.</p>
      </PageHeading>
      <Link href="/">Return to the sample routes</Link>
    </>
  );
}
