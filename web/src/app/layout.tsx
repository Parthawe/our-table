import type { Metadata } from "next";
import Link from "next/link";
import { Inter, Libre_Caslon_Text, Tiro_Devanagari_Marathi } from "next/font/google";
import "./globals.css";
import "./curation.css";
import { SiteChrome, SiteFooter } from "../components/site-notice";
import { staticDemo } from "../lib/static-demo";
import { hostedLive } from "../server/public-mode";

// Build board v44, §1.3: one serif everywhere (Libre Caslon Text), Inter for tiny labels and the one
// plain word in a sentence, and Tiro Devanagari Marathi for Marathi. All three are SIL OFL; next/font
// downloads them at build time and serves them from this site.
const serif = Libre_Caslon_Text({
  weight: ["400", "700"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-serif",
});
const sans = Inter({
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});
// Only on a page that shows some Devanagari (captions, the language choice, Marathi cards).
const marathi = Tiro_Devanagari_Marathi({
  weight: "400",
  subsets: ["devanagari"],
  display: "swap",
  preload: false,
  variable: "--font-mr",
});

export const metadata: Metadata = {
  // The open site (saidoverdinner.com) is the real table, not a sample.
  title: { default: staticDemo ? "Said Over Dinner · Stored sample" : hostedLive() ? "Said Over Dinner" : "Said Over Dinner · Local sample", template: "%s · Said Over Dinner" },
  description: staticDemo ? "A public replay of one stored, labeled sample encounter for Said Over Dinner." : hostedLive()
    ? "Two people sit face to face and tell each other about a meal. Claude paints the dish they share."
    : "A local sample encounter for Said Over Dinner using stored, labeled example content.",
  robots: { index: false, follow: false },
  // The picture a shared link shows (the home page's plates and title).
  metadataBase: new URL("https://saidoverdinner.com"),
  openGraph: { siteName: "Said Over Dinner", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Said Over Dinner: three painted plates, two with question notes" }] },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${marathi.variable}`}>
      <body>
        <SiteChrome>
          <a className="skip-link" href="#main">Skip to content</a>
          <header className="site-header">
            <Link className="wordmark" href="/">Said Over Dinner</Link>
            {/* The table is the experience: the only routes offered are the table and its sample. */}
            <nav aria-label="Routes">
              {!staticDemo && <Link href="/table-mode">Table</Link>}
              <Link href={staticDemo ? "/replay" : "/table-mode?replay=1"}>Sample</Link>
            </nav>
          </header>
        </SiteChrome>
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter hosted={hostedLive()} />
      </body>
    </html>
  );
}
