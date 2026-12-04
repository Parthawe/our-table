import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { Kalam } from "next/font/google";
import "./globals.css";
import "./curation.css";
import { SiteChrome, SiteFooter } from "../components/site-notice";
import { staticDemo } from "../lib/static-demo";
import { hostedLive } from "../server/public-mode";

const caveat = localFont({
  src: "../assets/fonts/Caveat-Variable.ttf",
  weight: "400 700",
  display: "swap",
  variable: "--font-caveat",
});
// Live captions and the language choice show Marathi, which Caveat can't draw. Kalam is a handwritten
// Devanagari face (Indian Type Foundry, SIL OFL); only its Devanagari letters are loaded, and only on
// a page that shows some, so Latin text stays Caveat.
const kalam = Kalam({
  subsets: ["devanagari"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  variable: "--font-devanagari",
});

export const metadata: Metadata = {
  // The open site (saidoverdinner.com) is the real table, not a sample.
  title: { default: staticDemo ? "Said Over Dinner · Stored sample" : hostedLive() ? "Said Over Dinner" : "Said Over Dinner · Local sample", template: "%s · Said Over Dinner" },
  description: staticDemo ? "A public replay of one stored, labeled sample encounter for Said Over Dinner." : hostedLive()
    ? "Two people sit face to face and tell each other about a meal. Claude paints the dish they share."
    : "A local sample encounter for Said Over Dinner using stored, labeled example content.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${caveat.variable} ${kalam.variable}`}>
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
