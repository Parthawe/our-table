import type { Segment } from "./turn-stream.ts";

// One turn of the browser's own speech recognition (the Web Speech API), used when Deepgram isn't
// connected. It needs no key and costs nothing. In Chrome the audio goes to Google's speech service
// to be transcribed; the consent text says so. It listens through the system's default microphone,
// so it can't pick one seat's channel: whoever speaks during a turn is transcribed.
// It has the same surface as TurnStream so SpeechCapture can use either.

type ResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
export type RecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { resultIndex: number; results: ResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};
export type RecognitionFactory = () => RecognitionLike | null;

type Options = {
  create: RecognitionFactory;
  lang: string;
  firstSeq?: number;
  now?: () => number;
  // How long the recognizer may take to start before the turn gives up and falls back to typing.
  startTimeoutMs?: number;
  onInterim: (text: string) => void;
  onFinal: (segment: Segment) => void;
  onDrop: (reason: string) => void;
};

export const START_TIMEOUT_MS = 5000;

// Errors that end the turn. "no-speech" (a silent stretch) and "aborted" (our own stop) are not failures.
const fatal: Record<string, string> = {
  "not-allowed": "This browser didn't allow speech recognition. Allow the microphone for this page, or type instead.",
  "service-not-allowed": "This browser's speech recognition service isn't available. Type instead.",
  "audio-capture": "No microphone was found for speech recognition.",
  network: "Speech recognition lost its connection. Check the internet connection, or type instead.",
  "language-not-supported": "This browser can't recognise speech in this language. Type instead.",
};

export class BrowserTurnStream {
  private recognition: RecognitionLike | null = null;
  private finishing = false;
  private ended: (() => void) | null = null;
  private startedAt = 0;
  private stoppedAt = 0;
  private seq: number;
  private restarts = 0;
  private readonly options: Options;

  constructor(options: Options) {
    this.options = options;
    this.seq = (options.firstSeq ?? 1) - 1;
  }

  private now() { return (this.options.now ?? Date.now)(); }

  // Seconds this turn has been listening, for the per-turn length limit.
  get secondsSent() { return this.startedAt ? ((this.stoppedAt || this.now()) - this.startedAt) / 1000 : 0; }

  open(): Promise<void> {
    const recognition = this.options.create();
    if (!recognition) return Promise.reject(new Error("This browser has no speech recognition. Use Chrome, or type instead."));
    this.recognition = recognition;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = this.options.lang;
    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = (result[0]?.transcript ?? "").trim();
        if (!text) continue;
        if (result.isFinal) { this.seq += 1; this.options.onFinal({ seq: this.seq, text }); }
        else interim += `${text} `;
      }
      this.options.onInterim(interim.trim());
    };
    recognition.onerror = (event) => {
      const reason = fatal[event.error];
      if (reason && !this.finishing) { this.finishing = true; this.options.onDrop(reason); }
    };
    // Chrome ends a continuous session on its own after a pause. Until the turn is finished, start it again.
    recognition.onend = () => {
      if (!this.finishing && this.restarts < 200) {
        this.restarts += 1;
        try { recognition.start(); return; } catch { /* falls through to a drop */ }
        this.finishing = true;
        this.options.onDrop("Speech recognition stopped. Resume recording, or type instead.");
      }
      this.stoppedAt ||= this.now();
      this.ended?.();
    };
    return new Promise((resolve, reject) => {
      // A recognizer that never reports a start would leave Done disabled with no reason given.
      const timer = setTimeout(() => {
        recognition.onstart = null;
        this.finishing = true;
        try { recognition.abort(); } catch { /* already stopped */ }
        reject(new Error("Speech recognition didn't start."));
      }, this.options.startTimeoutMs ?? START_TIMEOUT_MS);
      recognition.onstart = () => { clearTimeout(timer); this.startedAt ||= this.now(); recognition.onstart = null; resolve(); };
      try { recognition.start(); } catch (error) { clearTimeout(timer); reject(error instanceof Error ? error : new Error("Speech recognition couldn't start.")); }
    });
  }

  // Audio goes straight from the microphone to the browser's recognizer; there is nothing to forward.
  send() {}

  // Stops listening and waits briefly for the last words to be finalized.
  async finish(timeoutMs = 2500): Promise<{ drained: boolean }> {
    const recognition = this.recognition;
    if (!recognition || this.finishing) { this.stoppedAt ||= this.now(); return { drained: true }; }
    this.finishing = true;
    const drained = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => { this.ended = null; resolve(false); }, timeoutMs);
      this.ended = () => { clearTimeout(timer); this.ended = null; resolve(true); };
      try { recognition.stop(); } catch { clearTimeout(timer); resolve(true); }
    });
    this.stoppedAt ||= this.now();
    return { drained };
  }

  abort() {
    this.finishing = true;
    this.stoppedAt ||= this.now();
    try { this.recognition?.abort(); } catch { /* already stopped */ }
  }
}

// The browser's recognizer, if it has one (Chrome and Edge expose the prefixed name).
export function browserRecognition(): RecognitionFactory {
  return () => {
    if (typeof window === "undefined") return null;
    const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    return Ctor ? new Ctor() : null;
  };
}

export function hasBrowserRecognition() {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return typeof w.SpeechRecognition === "function" || typeof w.webkitSpeechRecognition === "function";
}
