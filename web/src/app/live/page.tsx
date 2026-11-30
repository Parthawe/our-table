import type { Metadata } from "next";
import LiveEncounter from "../../components/live-encounter";

export const metadata: Metadata = { title: "Live table" };

export default function LivePage() { return <LiveEncounter />; }
