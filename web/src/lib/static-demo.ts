// True only in the GitHub Pages export (OUR_TABLE_STATIC=1, see next.config.ts).
// That copy has no server: it shows the stored sample and a dated MoMA snapshot.
export const staticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
export const repoUrl = "https://github.com/Parthawe/our-table";
