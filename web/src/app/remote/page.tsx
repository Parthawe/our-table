import type { Metadata } from "next";
import { PhoneRemote } from "../../components/phone-remote";
import "./remote.css";

export const metadata: Metadata = { title: "Remote", robots: { index: false, follow: false } };

// The phone remote for /present and /replay. Opened from the QR code the screen shows (press Q there).
export default function RemotePage() {
  return <PhoneRemote />;
}
