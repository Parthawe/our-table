import type { Metadata } from "next";
import { PageHeading } from "../../../components/page-heading";
import { samplePlate } from "../../../fixtures/demo";

export const metadata: Metadata = { title: "Sample plate" };

export default function DemoPlatePage() {
  return (
    <>
      <PageHeading eyebrow="Plate shell · fictional sample" title={samplePlate.label}>
        <p>This fixture shows the two content layers. All story summaries and listening responses below are invented paraphrases.</p>
      </PageHeading>
      <div className="plate-layout">
        <section className="plain-section" aria-labelledby="food-heading">
          <h2 id="food-heading">Food image</h2>
          <div className="artwork-placeholder">
            <p>Illustration not connected</p>
            <p className="muted">No image has been generated for this sample.</p>
          </div>
          <p>{samplePlate.composition}</p>
        </section>
        <section className="plain-section" aria-labelledby="story-heading">
          <h2 id="story-heading">Story layer</h2>
          {samplePlate.stories.map((story) => (
            <article className="source-story" key={story.id}>
              <h3>{story.speaker}&apos;s meal memory</h3>
              <p>{story.meal}</p>
              <h3>What {story.listener} noticed</h3>
              <p>{story.response}</p>
            </article>
          ))}
        </section>
      </div>
      <p className="closing-note">In the planned encounter, naming happens together on a physical card. This sample is untitled and has no saved contribution or QR keepsake.</p>
    </>
  );
}
