import type { Metadata } from "next";
import { databaseConfigured } from "../../server/db";
import { headers } from "next/headers";
import { SavedPlatesAdmin } from "../../components/saved-plates-admin";
import { MannersLog } from "../../components/manners-log";
import { keepOrigin, lanAddresses } from "../../server/keepsakes";
import { hostedLive } from "../../server/public-mode";

export const metadata: Metadata = { title: "Operator" };
export const dynamic = "force-dynamic";

export default async function OperatorPage() {
  const hosted = hostedLive();
  const origin = hosted ? null : keepOrigin((await headers()).get("host"));
  const overridden = !!process.env.OUR_TABLE_KEEP_ORIGIN?.trim();
  const others = lanAddresses().map((item) => item.address).filter((address) => origin && !origin.includes(`//${address}:`));
  return <div className="operator">
    <header className="operator-heading">
      <h1>Operator</h1>
      <p>No sign-in. Only the computer running the table can open this page and the table&apos;s API. Under <code>npm run table</code>, other devices on the network get keepsake links (<code>/k/…</code>) and nothing else. Don&apos;t forward the port or run the table on a public network.</p>
    </header>
    <dl className="capability-list">
      <div><dt>Table</dt><dd><a href="/table-mode">/table-mode</a>, full screen. To clear it, hold &ldquo;Next pair&rdquo; in the bottom-right corner of the screen, then confirm. A finished encounter returns to the start after three quiet minutes.</dd></div>
      <div><dt>Microphone</dt><dd>Deepgram Nova-3 Multilingual when <code>DEEPGRAM_API_KEY</code> is set in <code>web/.env.local</code>; otherwise turns are typed. Pick the receiver, swap seats and check levels on the notice screen before Begin. See planning/30-live-speech-capture.md.</dd></div>
      <div><dt>Drawing</dt><dd>Claude composes the plate from the two people&apos;s words.</dd></div>
      <div><dt>Saved plates</dt><dd>Only when both seats agree. Public fields only, in a local git-ignored file. Nothing is published.</dd></div>
      <div><dt>Keepsake QR codes</dt><dd>{origin ? <>
        Phones are sent to <code>{origin}/k/…</code>{overridden ? " (set by OUR_TABLE_KEEP_ORIGIN)" : ""}. To check it, save a plate and scan its QR code with a phone on the venue Wi-Fi.
        {others.length ? <> This computer also has {others.map((address, index) => <span key={address}>{index ? ", " : ""}<code>{address}</code></span>)}. If the venue Wi-Fi uses one of those, set <code>OUR_TABLE_KEEP_ORIGIN=http://&lt;address&gt;:3100</code> in <code>web/.env.local</code> and restart.</> : null}
      </> : databaseConfigured() ? "This hosted copy saves a plate both people keep in its database (DATABASE_URL), with the dish's picture for the QR code to this site's /k/… page. To remove a plate, delete its row in said_plates; its picture goes with it." : "This hosted copy keeps no plates. When a pair keeps theirs, it stores only the dish's picture and name, for seven days at most, and shows a QR code to this site's /k/… page. The host's disk is temporary, so a redeploy or restart removes them sooner. Set DATABASE_URL to keep plates."}</dd></div>
    </dl>
    <SavedPlatesAdmin />
    <MannersLog />
  </div>;
}
