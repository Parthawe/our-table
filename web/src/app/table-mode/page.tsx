import type { Metadata } from "next";
import FacingTable from "../../components/facing-table";
import LiveEncounter from "../../components/live-encounter";

export const metadata: Metadata = { title: "Table" };

// The installation view: the live encounter full-screen, without site navigation.
// ?idle=<seconds> shortens the idle return for rehearsal (minimum 20 seconds).
// ?replay=1 plays the offline demo replay of a test encounter (see presentation/backup-run.md).
// The table is face to face (storyboard V2); ?layout=corner keeps the earlier corner table as a fallback.
// On a wide screen the two seats sit at the left and right; ?seats=stacked puts them top and bottom.
export default async function TableModePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const requested = Number(params.idle);
  const idleSeconds = Number.isFinite(requested) && requested >= 20 ? Math.min(requested, 3600) : 180;
  if (params.layout === "corner") return <LiveEncounter tableMode idleSeconds={idleSeconds} replay={params.replay === "1"} />;
  return <FacingTable idleSeconds={idleSeconds} replay={params.replay === "1"} stacked={params.seats === "stacked"} />;
}
