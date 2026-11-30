import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import "./globals.css";

const caveat = localFont({
  src: "../assets/fonts/Caveat-Variable.ttf",
  weight: "400 700",
  display: "swap",
  variable: "--font-caveat",
});

export const metadata: Metadata = {
  title: { default: "Our Table · Local sample", template: "%s · Our Table sample" },
  description: "Local route shells for Our Table using fictional sample data.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={caveat.variable}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="site-header">
          <Link className="wordmark" href="/">Our Table</Link>
          <nav aria-label="Sample routes">
            <Link href="/table">Table</Link>
            <Link href="/plate/demo">Sample plate</Link>
            <Link href="/operator">Operator</Link>
          </nav>
        </header>
        <div className="sample-notice">
          <strong>Sample data</strong>
          <span>Local prototype. No live recording or generation.</span>
        </div>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          Fictional examples only. Nothing entered, recorded, saved, or published here.
        </footer>
      </body>
    </html>
  );
}
