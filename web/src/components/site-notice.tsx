"use client";

import { usePathname } from "next/navigation";
import { repoUrl, staticDemo } from "../lib/static-demo";

// The table (and its public replay) is the installation view: no site header or footer.
// The home page carries its own name and place setting, so it has no header either.
const isTable = (pathname: string | null) => !!pathname && (pathname.startsWith("/table-mode") || pathname.startsWith("/replay"));
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return isTable(pathname) || pathname === "/" ? null : <>{children}</>;
}

// One quiet line. Pages that need more say it themselves.
export function SiteFooter({ hosted = false }: { hosted?: boolean }) {
  const pathname = usePathname();
  if (isTable(pathname)) return null;
  return <footer className={pathname === "/" ? "site-footer home-footer" : "site-footer"}>
    {staticDemo ? <>A sample of the table, played in your browser. Nothing is sent or saved. <a href={repoUrl}>Source on GitHub</a></> :
      hosted ? "Nothing is kept online. A plate you both keep stays in this browser until the page is closed." :
        "A plate stays on this computer only when both people agree. Nothing is published."}
  </footer>;
}
