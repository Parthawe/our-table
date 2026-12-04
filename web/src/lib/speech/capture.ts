import { channelFor, seatLevels, type Seat } from "./channels.ts";
import { TurnStream, listenUrl, type Segment, type SocketFactory } from "./turn-stream.ts";
import { BrowserTurnStream, type RecognitionFactory } from "./browser-recognition.ts";

// Live capture for the four recorded turns. One microphone stream is opened after Begin (or by the
// operator's level check on the notice screen) and kept until listening B ends; each turn opens its
// own Deepgram stream carrying only the active seat's channel. Never used during the warm-up.

export type CaptureState = "off" | "starting" | "recording" | "interrupted" | "unavailable" | "stopping";
export type Failure = { kind: "microphone" | "speech" | "budget"; message: string };
export type TurnKey = "meal_a" | "meal_b" | "listening_a" | "listening_b";

export const captureLabels: Record<CaptureState, string> = {
  off: "Microphone off", starting: "Starting microphone…", recording: "Recording",
  interrupted: "Recording interrupted", unavailable: "Microphone unavailable", stopping: "Stopping recording…",
};

// The audio graph: device stream, channel split, meters, and the worklet that emits PCM.
export type AudioInput = {
  channelCount: number;
  sampleRate: number;
  deviceId: string | null;
  label: string;
  // Selects the channel whose PCM is emitted (null: none). Resolves once earlier audio is flushed.
  setChannel(channel: number | null): Promise<void>;
  onPcm(listener: ((pcm: ArrayBuffer) => void) | null): void;
  onEnded(listener: () => void): void;
  levels(): number[]; // dBFS per channel
  stop(): Promise<void>; // stops every track and closes the audio context
};

export type CaptureDeps = {
  openInput(deviceId: string | null): Promise<AudioInput>;
  post<T>(url: string, body: unknown, options?: { signal?: AbortSignal }): Promise<T>;
  startTimeoutMs?: number;
  socket: SocketFactory;
  recognition?: RecognitionFactory;
  lang?: string;
};

// Which service turns speech into text: Deepgram (a key on the server, one seat's channel per turn)
// or the browser's own recognizer (no key; the default microphone).
export type SpeechEngine = "deepgram" | "browser";
// The browser engine has no server allowance, so a turn is capped here instead.
export const BROWSER_TURN_SECONDS = 180;

type StreamLike = Pick<TurnStream, "open" | "finish" | "abort"> & { send(pcm: ArrayBuffer): void; readonly secondsSent: number };

type Ticket = { access_token: string; reservation: string; max_seconds: number };

export type Snapshot = {
  state: CaptureState;
  turn: TurnKey | null;
  seat: Seat | null;
  segments: Segment[];
  interim: string;
  correction: { text: string; upTo: number } | null;
  failure: Failure | null;
  notice: string; // a short, truthful line shown under the captions
  channelCount: number;
  inputLabel: string;
};

const initial: Snapshot = { state: "off", turn: null, seat: null, segments: [], interim: "", correction: null, failure: null, notice: "", channelCount: 0, inputLabel: "" };

// The words a finished turn contributes: the person's correction (covering the segments that existed
// when they edited) followed by every segment finalized after it.
export function turnText(snapshot: Pick<Snapshot, "segments" | "correction">) {
  const { segments, correction } = snapshot;
  const after = segments.filter((segment) => !correction || segment.seq > correction.upTo).map((segment) => segment.text);
  return [correction?.text.trim() ?? "", ...after].filter(Boolean).join(" ").trim();
}

// What capture should do in each encounter stage. Only the four recorded turns capture; the notice
// screen keeps an operator's level check open; every other stage (warm-up, waiting, reveal, naming,
// incomplete after Pass, ended after End, and the warm-up after Next pair) stops everything.
export function captureCommand(stage: string, speechOn: boolean): "start" | "stop" | "keep" {
  if ((turnKeys as readonly string[]).includes(stage)) return speechOn ? "start" : "keep";
  return stage === "notice" ? "keep" : "stop";
}
const turnKeys = ["meal_a", "meal_b", "listening_a", "listening_b"] as const;

export class SpeechCapture {
  private deps: CaptureDeps;
  private input: AudioInput | null = null;
  private opening: Promise<AudioInput> | null = null;
  private stream: StreamLike | null = null;
  private tickets = new WeakMap<StreamLike, Ticket>();
  private startup: AbortController | null = null;
  private failState: CaptureState | null = null;
  private generation = 0; // bumps on every stop, so late async work can tell it was cancelled
  private listeners = new Set<() => void>();
  private snap: Snapshot = initial;
  deviceId: string | null = null;
  swapped = false;
  engine: SpeechEngine = "deepgram";
  // The browser recognizer's language for the person speaking now (live captions: each seat chooses
  // its own). null: that person said no to the microphone, so the recognizer doesn't listen on their
  // turn. undefined until set: the language given in deps.
  private lang: string | null | undefined;
  private paused = false; // a turn is open, but not listening because lang is null
  private streamLang = ""; // the language the current browser stream was opened with

  constructor(deps: CaptureDeps) { this.deps = deps; }

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.snap;
  private set(patch: Partial<Snapshot>) { this.snap = { ...this.snap, ...patch }; this.listeners.forEach((listener) => listener()); }

  get active() { return !!this.input || !!this.opening || !!this.stream; }

  // Per-seat levels in dBFS: [left seat, right seat].
  levels(): [number, number] { return this.input ? seatLevels(this.input.levels(), this.swapped) : [-Infinity, -Infinity]; }

  setDevice(deviceId: string | null) { this.deviceId = deviceId; }
  setEngine(engine: SpeechEngine) { this.engine = engine; }

  // Live captions: the browser recognizer listens in one language at a time, so when the turn passes
  // to someone who speaks another, it is restarted in theirs (keeping every phrase so far). null stops
  // it listening until the next call with a language. Deepgram streams are left as they are.
  async listenIn(lang: string | null) {
    if (lang === this.lang) return;
    this.lang = lang;
    await this.relisten();
  }

  private async relisten() {
    const { turn, seat, state } = this.snap;
    if (this.engine !== "browser" || !turn || !seat || this.failState) return;
    const generation = this.generation;
    if (this.stream) {
      const want = this.lang === null ? null : this.lang ?? this.deps.lang ?? "en-US";
      if (state !== "recording" || this.streamLang === want) return;
      await this.closeStream(true);
      if (generation !== this.generation || this.stream || this.failState) return;
    } else if (!this.paused) return; // starting (it checks the language once open), or no turn open
    this.paused = false;
    this.set({ state: "off", interim: "" });
    await this.startTurn(turn, seat);
  }

  setSwapped(swapped: boolean) {
    this.swapped = swapped;
    const { seat } = this.snap;
    if (seat && this.stream && this.input) void this.input.setChannel(channelFor(seat, this.input.channelCount, swapped));
    this.set({});
  }

  // Opens the selected device (never silently the default when a device was chosen). Used by the
  // operator's level check on the notice screen and by the first recorded turn.
  async prepare(deviceId = this.deviceId) {
    if (this.input && this.input.deviceId === deviceId) return this.input;
    if (this.input) await this.releaseInput();
    this.deviceId = deviceId;
    const generation = this.generation;
    this.opening ??= this.deps.openInput(deviceId);
    let input: AudioInput;
    try {
      input = await this.opening;
    } finally {
      this.opening = null;
    }
    if (generation !== this.generation) { await input.stop(); throw new Cancelled(); }
    this.input = input;
    input.onEnded(() => this.fail({ kind: "microphone", message: "The microphone stopped sending sound." }, "interrupted"));
    this.set({ channelCount: input.channelCount, inputLabel: input.label });
    return input;
  }

  // Starts (or resumes) capture for a turn. Idempotent while that turn is already starting or recording.
  async startTurn(turn: TurnKey, seat: Seat) {
    if (this.snap.turn === turn && (this.snap.state === "starting" || this.snap.state === "recording")) return;
    if (this.snap.failure) return;
    const sameTurn = this.snap.turn === turn;
    if (this.engine === "browser" && this.lang === null) {
      // The person speaking now said no to the microphone: the turn is open, nothing is heard.
      this.paused = true;
      this.set({ state: "off", turn, seat, interim: "", notice: "", ...(sameTurn ? {} : { segments: [], correction: null }) });
      return;
    }
    this.paused = false;
    this.set({
      state: "starting", turn, seat, interim: "", notice: "",
      ...(sameTurn ? {} : { segments: [], correction: null }),
    });
    const generation = this.generation;
    let input: AudioInput;
    try {
      input = await this.prepare();
    } catch (error) {
      if (error instanceof Cancelled) return;
      this.fail({ kind: "microphone", message: microphoneMessage(error) }, "unavailable");
      return;
    }
    if (generation !== this.generation) return;
    if (this.engine === "browser") { await this.startBrowserTurn(input, generation); return; }
    const startup = new AbortController();
    this.startup = startup;
    const signal = AbortSignal.any([startup.signal, AbortSignal.timeout(this.deps.startTimeoutMs ?? 5000)]);
    let ticket: Ticket;
    try {
      const pending = this.deps.post<Ticket>("/api/live/speech/token", { turn }, { signal });
      // Even an adapter that resolves after cancellation must not leave its ticket unaccounted for.
      void pending.then((late) => { if (signal.aborted) void this.settle(late, 0); }, () => undefined);
      ticket = await abortable(pending, signal);
    } catch (error) {
      if (generation !== this.generation) return;
      const message = error instanceof Error ? error.message : "Speech couldn't start.";
      this.fail({ kind: /allowance/i.test(message) ? "budget" : "speech", message });
      return;
    } finally {
      if (this.startup === startup) this.startup = null;
    }
    if (generation !== this.generation) { void this.settle(ticket, 0); return; }
    const last = this.snap.segments.at(-1)?.seq ?? 0;
    const stream = new TurnStream({
      openTimeoutMs: this.deps.startTimeoutMs, url: listenUrl(input.sampleRate), token: ticket.access_token, sampleRate: input.sampleRate, socket: this.deps.socket, firstSeq: last + 1,
      onInterim: (interim) => { if (generation === this.generation && this.stream === stream) this.set({ interim }); },
      onFinal: (segment) => { if (generation === this.generation && (this.stream === stream || this.finishingStream === stream)) this.set({ segments: [...this.snap.segments, segment] }); },
      onDrop: (reason) => { if (this.stream === stream) this.fail({ kind: "speech", message: reason }, "interrupted"); },
    });
    this.tickets.set(stream, ticket);
    this.stream = stream;
    try {
      await stream.open();
    } catch (error) {
      if (this.stream === stream) {
        this.stream = null;
        void this.settleCurrent(stream);
        this.fail({ kind: "speech", message: error instanceof Error ? error.message : "Deepgram didn't accept the connection." });
      }
      return;
    }
    if (this.stream !== stream) { stream.abort(); return; }
    input.onPcm((pcm) => {
      if (this.stream !== stream) return;
      stream.send(pcm);
      if (stream.secondsSent >= ticket.max_seconds) void this.pause(`This turn reached its ${Math.round(ticket.max_seconds / 60)}-minute recording limit. Press Done when you're ready.`);
    });
    await input.setChannel(channelFor(seat, input.channelCount, this.swapped));
    if (this.stream !== stream) return;
    this.set({ state: "recording" });
  }

  private async startBrowserTurn(input: AudioInput, generation: number) {
    const create = this.deps.recognition;
    if (!create) { this.fail({ kind: "speech", message: "This browser has no speech recognition. Use Chrome, or type instead." }); return; }
    const last = this.snap.segments.at(-1)?.seq ?? 0;
    const lang = this.lang ?? this.deps.lang ?? "en-US";
    this.streamLang = lang;
    const stream: BrowserTurnStream = new BrowserTurnStream({
      create, lang, firstSeq: last + 1,
      onInterim: (interim) => { if (generation === this.generation && this.stream === stream) this.set({ interim }); },
      onFinal: (segment) => { if (generation === this.generation && (this.stream === stream || this.finishingStream === stream)) this.set({ segments: [...this.snap.segments, segment] }); },
      onDrop: (reason) => { if (this.stream === stream) this.fail({ kind: "speech", message: reason }, "interrupted"); },
    });
    this.stream = stream;
    try {
      await stream.open();
    } catch (error) {
      if (this.stream === stream) {
        this.stream = null;
        this.fail({ kind: "speech", message: error instanceof Error ? error.message : "Speech recognition couldn't start." });
      }
      return;
    }
    if (this.stream !== stream || generation !== this.generation) { stream.abort(); return; }
    // The level meter keeps reading the opened input; the recognizer listens on its own.
    input.onPcm(() => {
      if (this.stream === stream && stream.secondsSent >= BROWSER_TURN_SECONDS) {
        void this.pause(`This turn reached its ${Math.round(BROWSER_TURN_SECONDS / 60)}-minute recording limit. Press Done when you're ready.`);
      }
    });
    await input.setChannel(channelFor(this.snap.seat ?? "A", input.channelCount, this.swapped));
    if (this.stream !== stream) return;
    this.set({ state: "recording" });
    // The turn passed to someone else while this stream was starting.
    if (this.lang !== undefined && this.lang !== lang) await this.relisten();
  }

  // Opens a correction over everything finalized so far. Segments finalized later are kept after it.
  beginCorrection() {
    this.set({ correction: { text: turnText(this.snap), upTo: this.snap.segments.at(-1)?.seq ?? 0 } });
  }
  setCorrection(text: string) {
    this.set({ correction: { text, upTo: this.snap.correction?.upTo ?? this.snap.segments.at(-1)?.seq ?? 0 } });
  }

  private finishingStream: StreamLike | null = null;

  // Done: stop sending this seat's audio, drain every final segment, settle the budget, and return the
  // turn's words. The microphone stays open for the next turn unless stopAll follows.
  async finishTurn() {
    this.paused = false;
    const generation = this.generation;
    await this.closeStream(true);
    if (generation !== this.generation) return "";
    // Nothing is being sent now; the next turn (if any) starts its own stream.
    if (!this.failState) this.set({ state: "off", interim: "" });
    return turnText(this.snap);
  }

  // "Stop recording": end this turn's stream (keeping what was heard) and release the microphone.
  async pause(notice = "Recording stopped. Resume when you're ready, or type instead.") {
    const generation = this.generation;
    await this.closeStream(true);
    if (generation !== this.generation) return;
    await this.releaseInput();
    if (!this.snap.failure) this.set({ state: "off", interim: "", notice });
  }

  private async closeStream(drain: boolean) {
    const generation = this.generation;
    const stream = this.stream;
    if (!stream) return;
    this.stream = null;
    this.finishingStream = stream;
    if (this.input) await this.input.setChannel(null); // flushes audio already captured into the stream
    if (generation !== this.generation) {
      stream.abort();
      await this.settleCurrent(stream);
      return;
    }
    if (drain) {
      const pending = this.snap.segments.length;
      const { drained } = await stream.finish();
      if (generation === this.generation && !drained && this.snap.segments.length === pending) this.set({ notice: "Some of the last words may be missing. Check the text before Done." });
    } else stream.abort();
    if (this.finishingStream === stream) this.finishingStream = null;
    await this.settleCurrent(stream);
  }

  private async settleCurrent(stream: StreamLike) {
    const ticket = this.tickets.get(stream);
    this.tickets.delete(stream);
    if (ticket) await this.settle(ticket, stream.secondsSent);
  }

  private async settle(ticket: Ticket, seconds: number) {
    const signal = AbortSignal.timeout(3000);
    try { await abortable(this.deps.post("/api/live/speech/settle", { reservation: ticket.reservation, seconds }, { signal }), signal); } catch { /* stays reserved */ }
  }

  private async releaseInput() {
    const input = this.input;
    this.input = null;
    if (input) { input.onPcm(null); await input.stop(); }
  }

  // Stops everything: the Deepgram stream (without waiting for results) and every device track.
  // Used after listening B, on End, Next pair, Start over, Pass, a failure and unmount.
  async stopAll(options: { keepWords?: boolean } = {}) {
    this.generation += 1;
    this.paused = false;
    this.startup?.abort();
    this.startup = null;
    const finishing = this.finishingStream;
    this.finishingStream = null;
    finishing?.abort();
    const hadSomething = this.active;
    if (hadSomething && !this.failState) this.set({ state: "stopping" });
    await this.closeStream(false);
    if (finishing) await this.settleCurrent(finishing);
    const opening = this.opening;
    if (opening) await opening.then((input) => input.stop(), () => undefined);
    await this.releaseInput();
    if (options.keepWords) this.set({ state: this.failState ?? "off", interim: "" });
    else { this.failState = null; this.set({ ...initial }); }
  }

  // Clears a failure and the turn's words, ready for a new encounter.
  async reset() { await this.stopAll(); }

  private fail(failure: Failure, state: CaptureState = "off") {
    if (this.failState) return; // the first failure explains what happened
    this.failState = state;
    this.set({ failure, state, interim: "" });
    void this.stopAll({ keepWords: true });
  }
}

class Cancelled extends Error {}

function abortable<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error("Speech startup stopped or timed out. Type instead, or try again."));
    if (signal.aborted) { abort(); return; }
    signal.addEventListener("abort", abort, { once: true });
    pending.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

function microphoneMessage(error: unknown) {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError") return "Microphone permission was refused.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "The chosen microphone isn't connected.";
  if (name === "NotReadableError") return "The microphone is in use by another app or couldn't be opened.";
  return "The microphone couldn't be opened.";
}
