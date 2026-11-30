import type { Metadata } from "next";
import { PageHeading } from "../../components/page-heading";

export const metadata: Metadata = { title: "Table" };

export default function TablePage() {
  return (
    <>
      <PageHeading eyebrow="Table shell · sample data" title="What did you eat today?">
        <p>Sit side by side and start with a short conversation. This warm-up is unrecorded.</p>
      </PageHeading>
      <section className="plain-section" aria-labelledby="capture-heading">
        <h2 id="capture-heading">Microphone off</h2>
        <p>This sample has no microphone access. The participant flow and recording controls are awaiting integration.</p>
      </section>
      <section className="plain-section" aria-labelledby="sequence-heading">
        <h2 id="sequence-heading">The planned encounter</h2>
        <ol className="sequence">
          <li>Each person tells a meal memory.</li>
          <li>After both memories, one food image is requested. Each person shares a detail that stayed with them from the other story.</li>
          <li>Capture stops after listening. The listening responses shape a separate story layer around the food image.</li>
          <li>The pair writes a name on a physical card, then may explore an earlier plate.</li>
        </ol>
      </section>
    </>
  );
}
