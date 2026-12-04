import type { Metadata } from "next";
import FacingTable from "../../components/facing-table";
import { ReplayFit } from "../../components/replay-fit";

export const metadata: Metadata = { title: "Table replay" };

// The offline demo replay as its own static page, so the public GitHub Pages copy can show the
// real face-to-face table. It uses the authored fixtures in lib/replay.ts: no keys, no requests, nothing saved.
export default function ReplayPage() {
  // On a phone, the whole table scaled to fit (replay-fit.tsx); elsewhere, the table itself.
  return <ReplayFit><FacingTable replay /></ReplayFit>;
}
