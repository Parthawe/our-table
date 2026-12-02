"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SpeechCapture, captureLabels, turnText, type Snapshot } from "../lib/speech/capture";
import { meterFill } from "../lib/speech/channels";
import { browserSocket, listInputs, openBrowserInput } from "../lib/speech/browser-input";
import { browserRecognition } from "../lib/speech/browser-recognition";

// Live speech capture UI: the operator's microphone setup on the notice screen, the capture status
// line, and the active seat's captions with a small correction field. Styling lives in globals.css
// under the speech- prefix.

export const DEVICE_KEY = "our-table.speech.device";
export const SWAP_KEY = "our-table.speech.swap";
export const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };
export const write = (key: string, value: string | null) => {
  try { if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value); } catch { /* per-machine convenience only */ }
};

async function post<T>(url: string, body: unknown, options?: { signal?: AbortSignal }): Promise<T> {
  const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), cache: "no-store", signal: options?.signal });
  const json = await response.json().catch(() => ({ error: "The local server sent an unreadable answer." }));
  if (!response.ok) throw new Error(json.error ?? "The request failed.");
  return json as T;
}

export function useSpeechCapture() {
  const [capture] = useState(() => new SpeechCapture({
    openInput: openBrowserInput, post, socket: browserSocket, recognition: browserRecognition(),
    lang: typeof navigator === "undefined" ? "en-US" : navigator.language || "en-US",
  }));
  const snapshot = useSyncExternalStore(capture.subscribe, capture.getSnapshot, capture.getSnapshot);
  useEffect(() => {
    capture.setDevice(read(DEVICE_KEY));
    capture.setSwapped(read(SWAP_KEY) === "1");
    // Leaving the page always stops the stream and every microphone track.
    return () => { void capture.stopAll(); };
  }, [capture]);
  return { capture, snapshot };
}

export function CaptureStatus({ snapshot }: { snapshot: Snapshot }) {
  const symbol = snapshot.state === "recording" ? "●" : snapshot.state === "off" ? "○" : snapshot.state === "starting" || snapshot.state === "stopping" ? "◌" : "!";
  return <strong className={`speech-state speech-state-${snapshot.state}`}><span aria-hidden="true">{symbol} </span>{captureLabels[snapshot.state]}</strong>;
}

export function Meter({ capture, seat, label }: { capture: SpeechCapture; seat: 0 | 1; label: string }) {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const fill = meterFill(capture.levels()[seat]);
      if (bar.current) bar.current.style.transform = `scaleX(${fill})`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [capture, seat]);
  return <span className="speech-meter" role="img" aria-label={`${label} input level`}><span ref={bar} /></span>;
}

// Shown on the notice screen, before Begin. Opening the level check is the operator's choice; it
// sends nothing anywhere. The chosen device and seat swap are remembered on this computer.
export function MicSetup({ capture, snapshot }: { capture: SpeechCapture; snapshot: Snapshot }) {
  const [checking, setChecking] = useState(false);
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(capture.deviceId);
  const [swapped, setSwapped] = useState(capture.swapped);
  const [error, setError] = useState("");

  const open = async (id: string | null) => {
    setError("");
    try {
      await capture.prepare(id);
      setChecking(true);
      setDevices(await listInputs());
    } catch {
      setChecking(false);
      setError("Microphone unavailable. Check that the receiver is plugged in and that this page may use the microphone.");
    }
  };
  const choose = (id: string) => { setDeviceId(id); capture.setDevice(id); write(DEVICE_KEY, id); void open(id); };
  const swap = () => { const next = !swapped; setSwapped(next); capture.setSwapped(next); write(SWAP_KEY, next ? "1" : null); };
  const close = async () => { await capture.stopAll(); setChecking(false); };

  return <section className="speech-setup" aria-labelledby="speech-setup-heading">
    <h2 id="speech-setup-heading">Microphones</h2>
    {!checking ? <>
      <p>Each seat&apos;s clip-on microphone arrives on its own channel: left seat on channel 1, right seat on channel 2.</p>
      <button className="secondary-button" onClick={() => open(deviceId)}>Check microphones</button>
      <p className="supporting-copy">Level check only. Nothing is recorded or sent.</p>
    </> : <>
      <label className="speech-device"><span>Input</span>
        <select value={deviceId ?? ""} onChange={(event) => choose(event.target.value)}>
          {!deviceId && <option value="">System default</option>}
          {devices.map((device) => <option key={device.id} value={device.id}>{device.label}</option>)}
        </select>
      </label>
      <div className="speech-meters">
        <span>Left seat · channel {swapped ? 2 : 1}</span><Meter capture={capture} seat={0} label="Left seat" />
        <span>Right seat · channel {swapped ? 1 : 2}</span><Meter capture={capture} seat={1} label="Right seat" />
      </div>
      {snapshot.channelCount === 1 && <p role="note">This input arrives as one channel, so both seats share it. Put the receiver in split (stereo) mode to separate them.</p>}
      <div className="action-row">
        <button className="secondary-button" aria-pressed={swapped} onClick={swap}>Swap seats</button>
        <button className="quiet-button" onClick={close}>Close check</button>
      </div>
      <p className="supporting-copy">Ask each person to speak: only their own seat&apos;s meter should move. Nothing is recorded or sent.</p>
    </>}
    {error && <p role="alert">{error}</p>}
  </section>;
}

// The active seat's captions during a recorded turn. Finalized words are full ink; words still being
// heard are muted and may change. The correction field fixes a misheard word before Done.
export function SpeechTurn({ capture, snapshot, seat, onResume }: {
  capture: SpeechCapture; snapshot: Snapshot; seat: "A" | "B"; onResume: () => void;
}) {
  const seatLabel = seat === "A" ? "Left seat" : "Right seat";
  const [editing, setEditing] = useState(false);
  const recording = snapshot.state === "recording" || snapshot.state === "starting";
  const finals = snapshot.correction ? turnText({ segments: snapshot.segments.filter((s) => s.seq <= snapshot.correction!.upTo), correction: snapshot.correction }) : "";
  const later = snapshot.segments.filter((s) => !snapshot.correction || s.seq > snapshot.correction.upTo);
  return <div className="speech-turn">
    <div className="speech-captions" aria-live="off">
      {!snapshot.correction && !later.length && !snapshot.interim && <p className="supporting-copy">{recording ? `Listening to the ${seatLabel.toLowerCase()}…` : "Nothing heard yet."}</p>}
      <p>
        {finals && <span className="speech-final">{finals} </span>}
        {later.map((segment) => <span className="speech-final" key={segment.seq}>{segment.text} </span>)}
        {snapshot.interim && <span className="speech-interim">{snapshot.interim}</span>}
      </p>
    </div>
    {snapshot.state === "recording" && <div className="speech-active-meter"><span>{seatLabel}</span><Meter capture={capture} seat={seat === "A" ? 0 : 1} label={seatLabel} /></div>}
    {snapshot.notice && <p className="supporting-copy" role="status">{snapshot.notice}</p>}
    {editing ? <label className="speech-correction"><span>Correct a word (for example a dish name)</span>
      <input value={snapshot.correction?.text ?? ""} maxLength={2500} autoFocus
        onChange={(event) => capture.setCorrection(event.target.value)}
        onKeyDown={(event) => { if (event.key === "Enter") setEditing(false); }} />
      <button className="quiet-button" onClick={() => setEditing(false)}>Keep this</button>
    </label> : <button className="quiet-button" disabled={!snapshot.segments.length}
      onClick={() => { capture.beginCorrection(); setEditing(true); }}>Correct a word</button>}
    {recording ? <button className="quiet-button" onClick={() => capture.pause()}>Stop recording</button> :
      snapshot.state === "off" && !snapshot.failure && <button className="secondary-button" onClick={onResume}>Resume recording</button>}
  </div>;
}
