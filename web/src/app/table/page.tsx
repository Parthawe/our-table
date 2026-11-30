import type { Metadata } from "next";
import SampleEncounter from "../../components/sample-encounter";

export const metadata: Metadata = { title: "Table" };

export default function TablePage() { return <SampleEncounter />; }
