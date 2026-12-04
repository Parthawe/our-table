"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// The sample on a phone. The table is laid out for a big shared screen and sizes itself from the
// window, so on a phone its notes and captions would spill off the edges. Here the phone instead shows
// the whole table at its portrait size (1080 × 1920; 1440 × 900 when the phone is held sideways) inside
// a frame, scaled down to fit, like a picture of the real screen. Bigger screens get the table itself.
const subscribe = (change: () => void) => {
  window.addEventListener("resize", change);
  window.addEventListener("orientationchange", change);
  return () => { window.removeEventListener("resize", change); window.removeEventListener("orientationchange", change); };
};
// "none", or the window's size when the frame is used (so a turn of the phone re-scales it).
const snapshot = () => {
  if (new URLSearchParams(window.location.search).has("frame")) return "none";
  const w = window.innerWidth, h = window.innerHeight;
  return w < 760 || h < 520 ? `${w}x${h}` : "none";
};

export function ReplayFit({ children }: { children: React.ReactNode }) {
  const fit = useSyncExternalStore(subscribe, snapshot, () => "none");
  if (fit === "none") return <>{children}</>;
  const [w, h] = fit.split("x").map(Number);
  const stage = h >= w ? { w: 1080, h: 1920 } : { w: 1440, h: 900 };
  const scale = Math.min(w / stage.w, h / stage.h);
  return <div className="replay-fit">
    <iframe src="/replay?frame=1" title="Said Over Dinner: a sample encounter at the table"
      style={{ width: stage.w, height: stage.h, transform: `translate(-50%, -50%) scale(${scale})` }} allow="autoplay" />
    <Link className="replay-fit-home" href="/">Said Over Dinner</Link>
  </div>;
}
