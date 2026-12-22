"use client";

import { useEffect, useState } from "react";

// The phone's side of the remote (server/remote.ts): big buttons that send to the screen's room.
// The room code comes from the QR code the screen shows (/remote?room=…).
export function PhoneRemote() {
  const [room, setRoom] = useState<string | null>(null);
  const [state, setState] = useState<"ready" | "sending" | "sent" | "error">("ready");
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("room");
    const valid = code && /^[a-z0-9]{6}$/.test(code) ? code : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address
    setRoom(valid);
    if (valid) void post({ room: valid, cmd: "hello" }).catch(() => setState("error"));
  }, []);
  const send = async (cmd: "next" | "back" | "pause") => {
    if (!room) return;
    setState("sending");
    navigator.vibrate?.(20);
    try { await post({ room, cmd }); setState("sent"); } catch { setState("error"); }
  };
  if (!room) return <section className="phone-remote"><h1>Said Over Dinner remote</h1><p>Scan the QR code on the screen to connect. On the table, press Q to show it.</p></section>;
  return <section className="phone-remote">
    <h1>Said Over Dinner remote</h1>
    <p className="remote-room">Room {room}</p>
    <button type="button" className="remote-next" onClick={() => send("next")}>Next</button>
    <div className="remote-row">
      <button type="button" onClick={() => send("back")}>Back</button>
      <button type="button" onClick={() => send("pause")}>Pause / Play</button>
    </div>
    <p className="remote-state" role="status">{state === "error" ? "Couldn't reach the screen. Scan the code on it again." : state === "sending" ? "Sending…" : state === "sent" ? "Sent." : "Connected."}</p>
  </section>;
}

async function post(body: unknown) {
  const response = await fetch("/api/remote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error("remote");
}
