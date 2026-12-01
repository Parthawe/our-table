import type { Metadata } from "next";
import LiveEncounter from "../../components/live-encounter";

export const metadata: Metadata = { title: "Table" };

// The installation view: the live encounter full-screen, without site navigation.
// ?idle=<seconds> shortens the idle return for rehearsal (minimum 20 seconds).
// ?replay=1 plays the offline demo replay of a test encounter (see presentation/backup-run.md).
export default async function TableModePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = Number(params.idle);
  const idleSeconds = Number.isFinite(requested) && requested >= 20 ? Math.min(requested, 3600) : 180;
  return <LiveEncounter tableMode idleSeconds={idleSeconds} replay={params.replay === "1"} />;
}
