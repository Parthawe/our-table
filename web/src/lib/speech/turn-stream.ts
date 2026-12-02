// One Deepgram live-transcription stream for one turn. The browser opens it with a short-lived
// token; the permanent key stays on the server. Docs checked November 30, 2026:
// https://developers.deepgram.com/reference/speech-to-text/listen-streaming
// https://developers.deepgram.com/docs/multilingual-code-switching (language=multi, endpointing=100)
// https://developers.deepgram.com/docs/finalize, https://developers.deepgram.com/docs/close-stream
// https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program (mip_opt_out)
// https://developers.deepgram.com/docs/using-the-sec-websocket-protocol

export type Segment = { seq: number; text: string };

export function listenUrl(sampleRate: number) {
  const params = new URLSearchParams({
    model: "nova-3",
    language: "multi", // Nova-3 Multilingual, code-switching within one stream
    encoding: "linear16",
    sample_rate: String(Math.round(sampleRate)),
    channels: "1", // only the active seat's channel is sent
    interim_results: "true",
    smart_format: "true",
    endpointing: "100", // Deepgram's recommendation for code-switching; captions only, never ends a turn
    mip_opt_out: "true", // exclude these requests from Deepgram's model-improvement program
  });
  return `wss://api.deepgram.com/v1/listen?${params}`;
}

// Deepgram documents browser auth as the subprotocols ["token", <key>]. Its docs don't show the
// form for a temporary access token; its SDKs have used ["bearer", <token>]. Try that first, then
// the documented "token" form with the same temporary token. The first live test settles which.
export const AUTH_SCHEMES = ["bearer", "token"] as const;

export type SocketLike = {
  readyState: number;
  binaryType: string;
  send(data: string | ArrayBuffer): void;
  close(code?: number, reason?: string): void;
  onopen: ((event: unknown) => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: unknown) => void) | null;
  onclose: ((event: { code?: number; reason?: string }) => void) | null;
};
export type SocketFactory = (url: string, protocols: string[]) => SocketLike;

type Handlers = { onInterim: (text: string) => void; onFinal: (segment: Segment) => void; onDrop: (reason: string) => void };
const OPEN = 1;
type StreamOptions = { url: string; token: string; sampleRate: number; socket: SocketFactory; firstSeq?: number; now?: () => number; openTimeoutMs?: number } & Handlers;

export class TurnStream {
  private socket: SocketLike | null = null;
  private finishing = false;
  private closed = false;
  private keepAlive: ReturnType<typeof setInterval> | null = null;
  private lastSend = 0;
  private rejectOpening: ((error: Error) => void) | null = null;
  private seq: number;
  samplesSent = 0;

  private readonly options: StreamOptions;
  // No parameter properties, so Node's type stripping can load this file in tests.
  constructor(options: StreamOptions) {
    this.options = options;
    this.seq = (options.firstSeq ?? 1) - 1;
  }

  get secondsSent() { return this.samplesSent / this.options.sampleRate; }

  // Resolves once a socket is open; rejects if every auth scheme fails before opening.
  async open() {
    let lastError = "Deepgram didn't accept the connection.";
    for (const scheme of AUTH_SCHEMES) {
      if (this.closed) throw new Error(lastError);
      try {
        await this.tryOpen([scheme, this.options.token]);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error.message : lastError;
      }
    }
    throw new Error(lastError);
  }

  private tryOpen(protocols: string[]) {
    return new Promise<void>((resolve, reject) => {
      const socket = this.options.socket(this.options.url, protocols);
      this.socket = socket; // A reset must also close a socket that is still connecting.
      socket.binaryType = "arraybuffer";
      let opened = false, settled = false;
      const fail = (error: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (this.rejectOpening === fail) this.rejectOpening = null;
        socket.onopen = socket.onerror = socket.onclose = socket.onmessage = null;
        if (socket.readyState === OPEN || socket.readyState === 0) socket.close(1000, "startup stopped");
        if (this.socket === socket) this.socket = null;
        reject(error);
      };
      const timer = setTimeout(() => {
        this.closed = true; // A timeout must not silently try another connection.
        fail(new Error("Speech connection didn't start in time. Type instead, or try again."));
      }, this.options.openTimeoutMs ?? 5000);
      this.rejectOpening = fail;
      socket.onopen = () => {
        if (settled || this.closed) return;
        opened = settled = true;
        clearTimeout(timer);
        this.rejectOpening = null;
        this.lastSend = this.now();
        this.keepAlive = setInterval(() => {
          if (this.socket?.readyState === OPEN && this.now() - this.lastSend > 4000) this.control("KeepAlive");
        }, 4000);
        resolve();
      };
      socket.onerror = () => { if (!opened) fail(new Error("Deepgram didn't accept the connection.")); };
      socket.onclose = (event) => {
        if (!opened) { fail(new Error(`Deepgram closed the connection before it opened${event.code ? ` (code ${event.code})` : ""}.`)); return; }
        this.handleClose(event);
      };
      socket.onmessage = (event) => { if (!this.closed) this.handleMessage(event.data); };
    });
  }

  private now() { return (this.options.now ?? Date.now)(); }
  private control(type: "KeepAlive" | "Finalize" | "CloseStream") { this.socket?.send(JSON.stringify({ type })); }

  send(pcm: ArrayBuffer) {
    if (this.finishing || this.closed || this.socket?.readyState !== OPEN) return false;
    this.socket.send(pcm);
    this.samplesSent += pcm.byteLength / 2;
    this.lastSend = this.now();
    return true;
  }

  private handleMessage(data: unknown) {
    if (typeof data !== "string") return;
    let message: { type?: string; is_final?: boolean; channel?: { alternatives?: { transcript?: string }[] } };
    try { message = JSON.parse(data); } catch { return; }
    if (message.type !== "Results") return;
    const text = (message.channel?.alternatives?.[0]?.transcript ?? "").trim();
    if (message.is_final) {
      // is_final marks settled text regardless of from_finalize, which Deepgram doesn't guarantee.
      if (text) this.options.onFinal({ seq: (this.seq += 1), text });
      this.options.onInterim("");
    } else this.options.onInterim(text);
  }

  private closeWaiters: (() => void)[] = [];
  private handleClose(event: { code?: number; reason?: string }) {
    if (this.closed) return;
    this.closed = true;
    if (this.keepAlive) clearInterval(this.keepAlive);
    this.closeWaiters.splice(0).forEach((resolve) => resolve());
    if (!this.finishing) this.options.onDrop(`The speech connection closed${event.code ? ` (code ${event.code})` : ""}.`);
  }

  // Done: flush buffered audio, ask Deepgram to send every remaining final result, and wait until
  // it closes the stream (CloseStream sends final results, then Metadata, then closes). Resolves
  // drained=false only if the close doesn't arrive in time; the stream is then closed here.
  async finish(timeoutMs = 5000) {
    if (this.closed) return { drained: true };
    if (this.socket?.readyState !== OPEN) { this.abort(); return { drained: true }; } // nothing was sent
    this.finishing = true;
    if (this.socket?.readyState === OPEN) { this.control("Finalize"); this.control("CloseStream"); }
    const drained = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => resolve(false), timeoutMs);
      this.closeWaiters.push(() => { clearTimeout(timer); resolve(true); });
    });
    if (!drained) this.abort();
    return { drained };
  }

  // Immediate stop, used on End, Next pair, unmount and failures. Late results are ignored.
  abort() {
    this.closed = true;
    this.rejectOpening?.(new Error("Speech connection cancelled."));
    this.finishing = true;
    if (this.keepAlive) clearInterval(this.keepAlive);
    const socket = this.socket;
    if (socket) {
      socket.onmessage = null;
      if (socket.readyState === OPEN || socket.readyState === 0) socket.close(1000, "stopped");
    }
    this.closed = true;
    this.closeWaiters.splice(0).forEach((resolve) => resolve());
  }
}
