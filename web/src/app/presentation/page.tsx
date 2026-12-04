import type { Metadata } from "next";

// The talk's slides live in a Claude artifact; this address opens them, in their own order. Not linked
// from the site and not indexed. It opens for whoever has access to the artifact.
const SLIDES = "https://claude.ai/artifact/EUhSZQKtRBzWY75STAkoLC";

export const metadata: Metadata = { title: "Presentation", robots: { index: false, follow: false } };

export default function PresentationPage() {
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
    {/* React places this in the page's head: the browser goes straight to the slides. */}
    <meta httpEquiv="refresh" content={`0;url=${SLIDES}`} />
    <p>Opening the presentation… <a href={SLIDES}>Open it here</a> if it doesn&apos;t open by itself.</p>
  </main>;
}
