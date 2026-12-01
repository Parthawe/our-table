import Link from "next/link";
import { HomeSetting } from "../components/home-setting";

export default function NotFound() {
  return <div className="quiet-page">
    <HomeSetting empty />
    <h1 className="home-title">Nothing on this plate</h1>
    <p className="home-line">This page isn&apos;t here.</p>
    <Link className="quiet-page-link" href="/">Back to the table</Link>
  </div>;
}
