"use client";

import { usePathname } from "next/navigation";

// Table mode is the installation view: no site header, notice or footer.
// Its own status line inside the encounter stays visible.
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return usePathname()?.startsWith("/table-mode") ? null : <>{children}</>;
}

// The live route sends typed words to Claude; every other route stays sample-only.
export function SiteNotice() {
  const live = usePathname()?.startsWith("/live");
  return <div className="sample-notice">
    <strong>{live ? "Live typed mode" : "Sample data"}</strong>
    <span>{live ? "Local prototype. Typed words go to Claude; MoMA's collection is searched after naming. Microphone off. Nothing saved unless both people choose to leave their plate on the table." : "Local prototype. No live recording or generation."}</span>
  </div>;
}

export function SiteFooter() {
  const pathname = usePathname();
  const live = pathname?.startsWith("/live");
  if (pathname?.startsWith("/table-mode")) return null;
  return <footer className="site-footer">
    {live ? "Typed live mode. No audio captured. A plate is saved on this computer only when both people agree; nothing is published." : "Sample content only. No audio captured; nothing published."}
  </footer>;
}
