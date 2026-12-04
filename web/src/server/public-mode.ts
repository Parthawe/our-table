// Public demo mode for a hosted link. Set OUR_TABLE_PUBLIC_DEMO=1 on the host.
// It locks everything that spends money or writes files: live Claude calls,
// saving plates, and operator removal. The stored sample stays available.
// MoMA title matching works only when OUR_TABLE_PASSCODE is also set, since it
// uses the organizer's MOMA_API_TOKEN.
export function publicDemo() {
  return process.env.OUR_TABLE_PUBLIC_DEMO === "1";
}

// Hosted live mode for a passcode-protected web link (OUR_TABLE_HOSTED=1 on the host). Live Claude
// calls and browser speech work. A plate both people keep goes to the database when DATABASE_URL is set (db.ts, online-store.ts); without one, only the dish's picture and name are kept on the host's disk, for seven days (keepsakes.ts). The spending ledger is also on disk.
// It never applies together with the public demo, which stays locked.
export function hostedLive() {
  return process.env.OUR_TABLE_HOSTED === "1" && !publicDemo();
}

// An open hosted copy (OUR_TABLE_OPEN=1 with OUR_TABLE_HOSTED=1): anyone can use it, with no passcode.
// The keys stay on the server; the spending ledger and per-visitor limits (visitor-limit.ts) bound
// what strangers can spend.
export function openHosted() {
  return hostedLive() && process.env.OUR_TABLE_OPEN === "1";
}

export function publicPageDestination(pathname: string) {
  if (publicDemo() && /^\/(table-mode|operator)(\/|$)/.test(pathname)) return "/";
  // The open site is for visitors; the operator page is for staff at the installation computer.
  if (openHosted() && /^\/operator(\/|$)/.test(pathname)) return "/";
  return null;
}
