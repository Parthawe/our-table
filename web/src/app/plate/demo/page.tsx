import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageHeading } from "../../../components/page-heading";
import { ownFood, ownPlate } from "../../../lib/sample-data";

export const metadata: Metadata = { title: "Sample plate" };

export default function DemoPlatePage() {
  return <>
    <PageHeading eyebrow="Stored sample preview" title="Sample shared plate">
      <p>{ownPlate.sample.label}</p>
      <p><Link href="/table">Start the sample encounter</Link> to replay the memories, listening, physical naming, and earlier-plate discovery.</p>
    </PageHeading>
    <div className="plate-layout">
      <figure className="plate-figure">
        <Image className="food-art" src={ownFood.src} alt={ownFood.alt} width={640} height={640} unoptimized />
        <figcaption>Authored SVG sample, not a generated participant result.</figcaption>
      </figure>
      <section className="plain-section" aria-labelledby="story-heading">
        <h2 id="story-heading">Two stored stories</h2>
        {ownPlate.origins.map((origin) => <article className="source-story" key={origin.slot}>
          <h3>Story {origin.slot} · paraphrase</h3><p>{origin.summary}</p>
          <h3>What {origin.listener!.slot} noticed · paraphrase</h3><p>{origin.listener!.text}</p>
        </article>)}
      </section>
    </div>
    <p className="closing-note">Interpretation: {ownPlate.combination_explanation}</p>
  </>;
}
