import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "./globals.css";
import { SiteChrome, SiteFooter, SiteNotice } from "../components/site-notice";

const caveat = localFont({
  src: "../assets/fonts/Caveat-Variable.ttf",
  weight: "400 700",
  display: "swap",
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  title: { default: "Our Table · Local sample", template: "%s · Our Table" },
  description: "A local sample encounter for Our Table using stored, labeled example content.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={caveat.variable}>
      <body>
        <SiteChrome>
          <a className="skip-link" href="#main">Skip to content</a>
          <header className="site-header">
            <Link className="wordmark" href="/">Our Table</Link>
            <nav aria-label="Routes">
              <Link href="/table">Sample table</Link>
              <Link href="/live">Live table</Link>
              <Link href="/table-mode">Table mode</Link>
              <Link href="/plate/demo">Sample plate</Link>
              <Link href="/operator">Operator</Link>
            </nav>
          </header>
          <SiteNotice />
        </SiteChrome>
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
