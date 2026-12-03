"use client";

import { useEffect, useState } from "react";
import type { SpeechCapture, Snapshot } from "../lib/speech/capture";
import { listInputs } from "../lib/speech/browser-input";
import { BrowserTurnStream, browserRecognition } from "../lib/speech/browser-recognition";
import { DEVICE_KEY, Meter, SWAP_KEY, write } from "./speech-capture";

// Staff check for the face-to-face table, shown after Allow and before the pair sits down: pick the
// receiver, watch each seat's meter, swap the channels if the wrong plate moves. The line on each
// meter is where that seat's plate starts to glow. The choice is remembered on this computer and
// shared with the corner table's check.

// Chrome's speech recognizer always listens to the system's input, whatever this page picked, so the
// receiver also has to be the Mac's input for anything to be transcribed.
const systemInput = (devices: { id: string; label: string }[]) =>
  devices.find((device) => device.id === "default")?.label.replace(/^Default\s*-\s*/i, "") ?? null;

// The meters show the microphone hears; this shows whether the browser's speech recognition turns
// that into words, which the symbols and the plate need. Some browsers have the recognizer but can't
// reach its service, and fail only once someone talks. Nothing heard here is kept.
type WordsCheck = { kind: "waiting" | "heard" | "failed"; text: string };
function useWordsCheck(): WordsCheck {
  const [check, setCheck] = useState<WordsCheck>({ kind: "waiting", text: "" });
  useEffect(() => {
    const stream = new BrowserTurnStream({
      create: browserRecognition(), lang: navigator.language || "en-US",
      onInterim: (text) => { if (text) setCheck({ kind: "heard", text }); },
      onFinal: (segment) => setCheck({ kind: "heard", text: segment.text }),
      onDrop: (reason) => setCheck({ kind: "failed", text: reason }),
    });
    stream.open().catch((error: Error) => setCheck({ kind: "failed", text: error.message }));
    return () => stream.abort();
  }, []);
  return check;
}

export function FacingMicCheck({ capture, snapshot, glowAt, onStart, onSkip }: {
  capture: SpeechCapture; snapshot: Snapshot; glowAt: number; onStart: () => void; onSkip: () => void;
}) {
  const [devices, setDevices] = useState<{ id: string; label: string }[]>([]);
  const [deviceId, setDeviceId] = useState<string | null>(capture.deviceId);
  const [swapped, setSwapped] = useState(capture.swapped);
  const [error, setError] = useState("");
  const words = useWordsCheck();

  useEffect(() => { listInputs().then(setDevices).catch(() => setDevices([])); }, []);

  const choose = async (id: string) => {
    setDeviceId(id); setError("");
    capture.setDevice(id); write(DEVICE_KEY, id);
    try { await capture.prepare(id); } catch { setError("That input didn't open. Check that the receiver is plugged in."); }
    setDevices(await listInputs().catch(() => devices));
  };
  const swap = () => { const next = !swapped; setSwapped(next); capture.setSwapped(next); write(SWAP_KEY, next ? "1" : null); };

  const system = systemInput(devices);
  const mismatch = system && snapshot.inputLabel && system !== snapshot.inputLabel;
  const mark = { "--glow-at": `${Math.round(((glowAt + 60) / 60) * 100)}%` } as React.CSSProperties;

  return <div className="mic-check" role="group" aria-label="Microphone check">
    <label className="mic-check-input"><span>Input</span>
      <select value={deviceId ?? ""} onChange={(event) => void choose(event.target.value)}>
        {!deviceId && <option value="">System default</option>}
        {devices.map((device) => <option key={device.id} value={device.id}>{device.label}</option>)}
      </select>
    </label>
    <div className="mic-check-meters" style={mark}>
      <span className="mic-check-seat seat-a">Top seat, orange · channel {swapped ? 2 : 1}</span>
      <Meter capture={capture} seat={0} label="Top seat" />
      <span className="mic-check-seat seat-b">Bottom seat, blue · channel {swapped ? 1 : 2}</span>
      <Meter capture={capture} seat={1} label="Bottom seat" />
    </div>
    <p className="mic-check-hint">Ask each person to talk. Only their own meter should pass the line.</p>
    {words.kind === "failed"
      ? <p className="mic-check-warn" role="alert">Speech recognition isn&apos;t working in this browser: {words.text} Without it there are no symbols and the meals are typed. Try Google Chrome.</p>
      : <p className="mic-check-words" role="status">{words.kind === "heard" ? <>Words heard: <q>{words.text}</q></> : "Words: say a sentence. It should appear here as text."}</p>}
    {snapshot.channelCount === 1 && <p className="mic-check-warn" role="note">This input is one channel, so both plates glow together and the order decides who said what. Put the receiver in split (stereo) mode.</p>}
    {mismatch && <p className="mic-check-warn" role="note">Transcription listens to the Mac&apos;s input, which is {system}. Set it to {snapshot.inputLabel} in System Settings › Sound › Input.</p>}
    {error && <p className="mic-check-warn" role="alert">{error}</p>}
    <div className="mic-check-actions">
      <button type="button" className="mic-allow" onClick={onStart}>Start the table</button>
      <button type="button" className="mic-skip" aria-pressed={swapped} onClick={swap}>Swap seats</button>
      <button type="button" className="mic-skip" onClick={onSkip}>Continue without it</button>
    </div>
  </div>;
}
