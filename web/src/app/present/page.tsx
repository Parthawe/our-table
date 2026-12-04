import type { Metadata } from "next";
import FacingTable from "../../components/facing-table";

// Not linked from anywhere, and not indexed: the presenters open it by its address.
export const metadata: Metadata = { title: "Table", robots: { index: false, follow: false } };

// The replay's encounter, moved on by hand for a live presentation: the two presenters sit side by side,
// swipe the notes, type the dish's name, tap through Explore and keep the plate. Each answer and its
// caption play when that person's turn comes. Same fixtures as /replay: no keys, no requests, nothing saved.
export default function PresentPage() {
  return <FacingTable replay drive />;
}
