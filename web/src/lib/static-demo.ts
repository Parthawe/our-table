// True only in the GitHub Pages export (OUR_TABLE_STATIC=1, see next.config.ts).
// That copy has no server: it shows the stored sample and a dated MoMA snapshot.
export const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
export const repoUrl = "https://github.com/Parthawe/our-table";
// The hosted live table (see handoffs/hosted-live.md), offered from the public copy once it exists.
// Only an https address is used; it's a public link, not a secret.
const liveUrl = process.env.NEXT_PUBLIC_LIVE_TABLE_URL ?? "";
export const hostedLiveTableUrl = /^https:\/\/[^\s"'<>]+$/.test(liveUrl) ? liveUrl.replace(/\/$/, "") + "/table-mode" : null;
