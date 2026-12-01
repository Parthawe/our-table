// Public demo mode for a hosted link. Set OUR_TABLE_PUBLIC_DEMO=1 on the host.
// It locks everything that spends money or writes files: live Claude calls,
// saving plates, and operator removal. The stored sample stays available.
// MoMA title matching works only when OUR_TABLE_PASSCODE is also set, since it
// uses the organizer's MOMA_API_TOKEN.
export function publicDemo() {
  return process.env.OUR_TABLE_PUBLIC_DEMO === "1";
}

// Hosted live mode for a passcode-protected web link (OUR_TABLE_HOSTED=1 on the host). Live Claude
// calls and browser speech work; nothing is written to the host's disk except the spending ledger.
// It never applies together with the public demo, which stays locked.
export function hostedLive() {
  return process.env.OUR_TABLE_HOSTED === "1" && !publicDemo();
}

export function publicPageDestination(pathname: string) {
  return publicDemo() && /^\/(table-mode|operator)(\/|$)/.test(pathname) ? "/" : null;
}
