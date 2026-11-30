"use client";

import { usePathname } from "next/navigation";

// The live route sends typed words to Claude; every other route stays sample-only.
export function SiteNotice() {
  const live = usePathname()?.startsWith("/live");
  return <div className="sample-notice">
    <strong>{live ? "Live typed mode" : "Sample data"}</strong>
    <span>{live ? "Local prototype. Typed words go to Claude; MoMA's collection is searched after naming. Microphone off. Nothing saved." : "Local prototype. No live recording or generation."}</span>
  </div>;
}

export function SiteFooter() {
  const live = usePathname()?.startsWith("/live");
  return <footer className="site-footer">
    {live ? "Typed live mode. No audio captured; nothing saved or published." : "Sample content only. No audio captured; nothing saved or published."}
  </footer>;
}
