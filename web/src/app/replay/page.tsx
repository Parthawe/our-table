import type { Metadata } from "next";
import LiveEncounter from "../../components/live-encounter";

export const metadata: Metadata = { title: "Table replay" };

// The offline demo replay as its own static page, so the public GitHub Pages copy can show the
// real corner table. It uses the authored fixtures in lib/replay.ts: no keys, no requests, nothing saved.
export default function ReplayPage() {
  return <LiveEncounter tableMode replay />;
}
