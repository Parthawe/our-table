"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";

export type RemoteCommand = "next" | "back" | "pause";

// The screen's side of the phone remote (server/remote.ts). It keeps a random room code for this tab,
// asks the server for the phone's presses, and hands each one to `onCommand`. Most replays never get a
// phone, so until the QR code is shown or a phone connects it asks every few seconds (a phone that
// reconnects to this room is still found), then about twice a second. A hidden tab doesn't ask.
// Q shows or hides a QR code that opens /remote for this room; it hides itself once a phone connects.
export function useRemoteControl(enabled: boolean, onCommand: (cmd: RemoteCommand) => void) {
  const [room, setRoom] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [phone, setPhone] = useState(false);
  const handler = useRef(onCommand);
  useEffect(() => { handler.current = onCommand; });
  const shownRef = useRef(false);
  useEffect(() => { shownRef.current = shown; }, [shown]);

  useEffect(() => {
    if (!enabled) return;
    let code: string | null = null;
    try { code = sessionStorage.getItem("said-remote-room"); } catch { /* private mode */ }
    if (!code || !/^[a-z0-9]{6}$/.test(code)) {
      const letters = "abcdefghjkmnpqrstuvwxyz23456789";
      code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");
      try { sessionStorage.setItem("said-remote-room", code); } catch { /* private mode */ }
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the code is made in the browser
    setRoom(code);
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !room) return;
    let after: number | null = null;
    let stopped = false;
    let seen = false;
    let timer = 0;
    const tick = async () => {
      if (!document.hidden) try {
        const response = await fetch(`/api/remote?room=${room}&after=${after ?? 0}`, { cache: "no-store" });
        if (response.ok) {
          const data = await response.json() as { seq: number; items: { seq: number; cmd: RemoteCommand }[]; phone: boolean };
          // On the first answer, presses from before this page opened are skipped.
          if (after !== null) for (const item of data.items) handler.current(item.cmd);
          after = data.seq;
          setPhone(data.phone);
          if (data.phone && !seen) { seen = true; setShown(false); }
        }
      } catch { /* try again on the next tick */ }
      if (!stopped) timer = window.setTimeout(tick, seen || shownRef.current ? 450 : 3000);
    };
    void tick();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [enabled, room]);

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.key === "q" || event.key === "Q") && !(event.target instanceof HTMLInputElement)) setShown((on) => !on);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);

  return { room, shown, phone };
}

const noSubscribe = () => () => undefined;

// The QR code card, upright in the top left corner of the screen (outside the table, which may be turned).
export function RemotePairing({ room, shown, phone }: { room: string | null; shown: boolean; phone: boolean }) {
  const origin = useSyncExternalStore(noSubscribe, () => window.location.origin, () => null);
  if (!shown || !room || !origin) return null;
  const url = `${origin}/remote?room=${room}`;
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  let d = "";
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (qr.modules.get(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return createPortal(<figure className="remote-pairing" role="dialog" aria-label="Connect a phone as a remote">
    <svg viewBox={`-2 -2 ${size + 4} ${size + 4}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect x="-2" y="-2" width="100%" height="100%" fill="#fff" /><path d={d} fill="#27261F" />
    </svg>
    <figcaption>Scan for the phone remote<small>Room {room}{phone ? " · phone connected" : ""} · Q hides this</small></figcaption>
  </figure>, document.body);
}
