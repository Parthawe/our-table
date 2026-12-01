"use client";

import { usePathname } from "next/navigation";
import { repoUrl, staticDemo } from "../lib/static-demo";

// The table (and its public replay) is the installation view: no site header, notice or footer.
// Its own status line inside the encounter stays visible.
const isTable = (pathname: string | null) => !!pathname && (pathname.startsWith("/table-mode") || pathname.startsWith("/replay"));
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return isTable(usePathname()) ? null : <>{children}</>;
}

// The live route sends typed words to Claude; every other route stays sample-only.
export function SiteNotice() {
  // The home page only offers the table and its sample; it needs no notice.
  if (usePathname() === "/") return null;
  if (staticDemo) return <div className="sample-notice">
    <strong>Stored sample</strong>
    <span>Public copy of the stored sample encounter. The live typed mode runs only on the installation computer. <a href={repoUrl}>Source on GitHub</a></span>
  </div>;
  return <LocalNotice />;
}

function LocalNotice() {
  const live = usePathname()?.startsWith("/live");
  return <div className="sample-notice">
    <strong>{live ? "Live typed mode" : "Sample data"}</strong>
    <span>{live ? "Local prototype. Typed words go to Claude; MoMA's collection is searched after naming. Microphone off. Nothing saved unless both people choose to leave their plate on the table." : "Local prototype. No live recording or generation."}</span>
  </div>;
}

export function SiteFooter() {
  const pathname = usePathname();
  const live = pathname?.startsWith("/live");
  if (isTable(pathname)) return null;
  if (pathname === "/") return <footer className="site-footer">
    {staticDemo ? <>The live table runs on the installation computer. <a href={repoUrl}>github.com/Parthawe/our-table</a></> : "A plate is kept on this computer only when both people agree. Nothing is published."}
  </footer>;
  if (staticDemo) return <footer className="site-footer">
    Stored sample content only. No audio captured, nothing generated or saved. <a href={repoUrl}>github.com/Parthawe/our-table</a>
  </footer>;
  return <footer className="site-footer">
    {live ? "Typed live mode. No audio captured. A plate is saved on this computer only when both people agree; nothing is published." : "Sample content only. No audio captured; nothing published."}
  </footer>;
}
