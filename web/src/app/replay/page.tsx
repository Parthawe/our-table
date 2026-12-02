import type { Metadata } from "next";
import FacingTable from "../../components/facing-table";

export const metadata: Metadata = { title: "Table replay" };

// The offline demo replay as its own static page, so the public GitHub Pages copy can show the
// real face-to-face table. It uses the authored fixtures in lib/replay.ts: no keys, no requests, nothing saved.
export default function ReplayPage() {
  return <FacingTable replay />;
}
