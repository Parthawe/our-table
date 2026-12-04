"use client";

import { useRef, useState } from "react";
import type { MomaWork } from "../lib/live-types";
import { momaDisplayImage, momaPage, timeBased, workKind } from "../lib/moma-media";
import { frames, tableArt } from "./facing-setting";
import "./moma-more.css";

// More works from MoMA's collection at the finish, after the one in the main frame: one at a time in a
// small drawn frame; swipe it or tap the arrows. MoMA's API documents no audio or video file
// (https://api.moma.org/Help), so a film, video or sound work links to its moma.org page like every
// other work and nothing plays here. Every URL is checked again before it reaches the page.
export function MomaMore({ works }: { works: MomaWork[] }) {
  const shown = works.flatMap((work) => {
    const url = momaPage(work.url);
    return url ? [{ ...work, url, thumbnail: momaDisplayImage(work.thumbnail), kind: work.kind || workKind(work) }] : [];
  }).slice(0, 3);
  const [at, setAt] = useState(0);
  const [shapes, setShapes] = useState<Record<string, "landscape" | "portrait">>({});
  const press = useRef<{ x: number; y: number } | null>(null);
  if (!shown.length) return null;

  const index = Math.min(at, shown.length - 1);
  const work = shown[index];
  const frame = frames[shapes[work.objectNumber] ?? "landscape"];
  const many = shown.length > 1;
  const go = (step: number) => setAt((index + step + shown.length) % shown.length);
  // The picture fills the frame's hole with a little bleed under the drawn edge.
  const hole = (bleed: number) => ({
    left: `${(frame.hole.left - bleed) * 100}%`, top: `${(frame.hole.top - bleed) * 100}%`,
    width: `${(1 + 2 * bleed - frame.hole.left - frame.hole.right) * 100}%`, height: `${(1 + 2 * bleed - frame.hole.top - frame.hole.bottom) * 100}%`,
  });

  return <section className="moma-more" aria-label="More from MoMA's collection">
    <p className="moma-more-hint" aria-live="polite">{many ? `Swipe for more · ${index + 1} of ${shown.length}` : "One more from MoMA"}</p>
    <figure className="moma-more-work" style={{ aspectRatio: frame.aspect }}
      onPointerDown={(event) => { press.current = { x: event.clientX, y: event.clientY }; }}
      onPointerCancel={() => { press.current = null; }}
      onPointerUp={(event) => {
        const start = press.current;
        press.current = null;
        if (!start || !many) return;
        const dx = event.clientX - start.x, dy = event.clientY - start.y;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      }}>
      {work.thumbnail
        // eslint-disable-next-line @next/next/no-img-element -- MoMA's own image host, checked by momaImage
        ? <img key={work.objectNumber} className="moma-more-image" src={work.thumbnail} alt={`${work.title} by ${work.artist}`} draggable={false} style={hole(0.02)}
          onLoad={(event) => {
            const { naturalWidth: w, naturalHeight: h } = event.currentTarget;
            if (w && h) setShapes((current) => ({ ...current, [work.objectNumber]: w >= h ? "landscape" : "portrait" }));
          }} />
        : <span key={work.objectNumber} className="moma-more-untitled" style={hole(0)}>{work.title}</span>}
      {timeBased(work.kind) && <span className="moma-more-kind">{work.kind}</span>}
      {/* eslint-disable-next-line @next/next/no-img-element -- Alfonssette's drawn frame */}
      <img className="moma-more-frame" src={tableArt(frame.file)} alt="" draggable={false} />
    </figure>
    <p className="moma-more-caption">
      {(work.match === "claude" || work.match === "mood") && work.connection && <span className="moma-more-connection">{work.connection}</span>}
      <span>{work.title}, {work.artist}{work.date ? `, ${work.date}` : ""} · {work.kind}</span>
      {work.onView && <span className="moma-more-onview">On view at MoMA</span>}
      <a href={work.url} target="_blank" rel="noopener noreferrer">{timeBased(work.kind) ? `About this ${work.kind} on moma.org ›` : "See it on moma.org ›"}</a>
    </p>
    {many && <div className="moma-more-nav">
      <button type="button" aria-label="Previous work" onClick={() => go(-1)}>‹</button>
      {shown.map((item, i) => <span key={item.objectNumber} className={`moma-more-dot${i === index ? " is-here" : ""}`} aria-hidden="true" />)}
      <button type="button" aria-label="Next work" onClick={() => go(1)}>›</button>
    </div>}
  </section>;
}
