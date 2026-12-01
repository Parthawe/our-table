import type { Metadata } from "next";
import { SavedPlatesAdmin } from "../../components/saved-plates-admin";

export const metadata: Metadata = { title: "Operator" };

export default function OperatorPage() {
  return <div className="operator">
    <header className="operator-heading">
      <h1>Operator</h1>
      <p>No sign-in. This page works only on the computer running the app (the server listens on 127.0.0.1) and must not be exposed on a network.</p>
    </header>
    <dl className="capability-list">
      <div><dt>Table</dt><dd><a href="/table-mode">/table-mode</a>, full screen. To clear it, hold &ldquo;Next pair&rdquo; in the bottom-right corner of the screen, then confirm. A finished encounter returns to the start after three quiet minutes.</dd></div>
      <div><dt>Microphone</dt><dd>Deepgram Nova-3 Multilingual when <code>DEEPGRAM_API_KEY</code> is set in <code>web/.env.local</code>; otherwise turns are typed. Pick the receiver, swap seats and check levels on the notice screen before Begin. See planning/30-live-speech-capture.md.</dd></div>
      <div><dt>Drawing</dt><dd>Claude composes the plate from the two people&apos;s words.</dd></div>
      <div><dt>Saved plates</dt><dd>Only when both seats agree. Public fields only, in a local git-ignored file. Nothing is published.</dd></div>
    </dl>
    <SavedPlatesAdmin />
  </div>;
}
