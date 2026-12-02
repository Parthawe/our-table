// Which build is running, so anyone can confirm a deploy without the passcode. It says only the
// commit (Render sets RENDER_GIT_COMMIT) and when this server started; nothing about visitors,
// keys or settings. The passcode proxy lets this one path through.
export const dynamic = "force-dynamic";
const startedAt = new Date().toISOString();

export function GET() {
  const commit = process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? null;
  return Response.json({ commit, startedAt }, { headers: { "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" } });
}
