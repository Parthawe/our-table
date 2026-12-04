"use client";

import { usePathname } from "next/navigation";
import { repoUrl, staticDemo } from "../lib/static-demo";

// The table (its public replay, and /present) is the installation view: no site header or footer.
// The home page carries its own name and place setting, so it has no header either.
const isTable = (pathname: string | null) => !!pathname && (pathname.startsWith("/table-mode") || pathname.startsWith("/replay") || pathname.startsWith("/present") || pathname.startsWith("/remote"));
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return isTable(pathname) || pathname === "/" ? null : <>{children}</>;
}

// One quiet line. Pages that need more say it themselves.
export function SiteFooter({ hosted = false }: { hosted?: boolean }) {
  const pathname = usePathname();
  // The hosted site shows no footer line.
  if (isTable(pathname) || (hosted && !staticDemo)) return null;
  return <footer className={pathname === "/" ? "site-footer home-footer" : "site-footer"}>
    {staticDemo ? <>A sample of the table, played in your browser. Nothing is sent or saved. <a href={repoUrl}>Source on GitHub</a></> :
      "A plate stays on this computer only when both people agree. Nothing is published."}
  </footer>;
}
