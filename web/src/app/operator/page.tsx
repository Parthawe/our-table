import type { Metadata } from "next";
import { PageHeading } from "../../components/page-heading";
import { SavedPlatesAdmin } from "../../components/saved-plates-admin";

export const metadata: Metadata = { title: "Operator" };

export default function OperatorPage() {
  return (
    <>
      <PageHeading eyebrow="Operator · local only" title="Local setup">
        <p>This page has no sign-in. It works only on the computer running the app (the server listens on 127.0.0.1), and must not be exposed on a network.</p>
      </PageHeading>
      <dl className="capability-list">
        <div><dt>Installation view</dt><dd><a href="/table-mode">/table-mode</a>: full-screen, no site navigation. Hold &ldquo;Next pair&rdquo; in the top-right corner, then confirm, to clear the table. Finished encounters return to the warm-up after three quiet minutes.</dd></div>
        <div><dt>Microphone and transcription</dt><dd>Deepgram Nova-3 Multilingual when <code>DEEPGRAM_API_KEY</code> is set in <code>web/.env.local</code>; otherwise turns are typed. Pick the receiver, swap seats and check levels on the notice screen before Begin. See planning/30-live-speech-capture.md.</dd></div>
        <div><dt>Interpretation and drawing</dt><dd>Claude, from typed words, on <a href="/live">/live</a> and <a href="/table-mode">/table-mode</a></dd></div>
        <div><dt>Saved plates</dt><dd>Only when both seats agree. Public fields only, in a local git-ignored file. Nothing is published.</dd></div>
        <div><dt>Operator authentication</dt><dd>Not implemented</dd></div>
      </dl>
      <SavedPlatesAdmin />
    </>
  );
}
