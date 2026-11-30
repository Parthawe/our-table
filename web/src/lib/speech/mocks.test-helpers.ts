// Test doubles for live speech: a scripted Deepgram WebSocket, a fake microphone input and a fake
// local server. Nothing here touches the network or a real device.
import type { SocketLike } from "./turn-stream.ts";
import type { AudioInput } from "./capture.ts";

export class MockSocket implements SocketLike {
  static all: MockSocket[] = [];
  readyState = 0;
  binaryType = "blob";
  sent: (string | ArrayBuffer)[] = [];
  closedByClient = false;
  onopen: ((event: unknown) => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: ((event: unknown) => void) | null = null;
  onclose: ((event: { code?: number; reason?: string }) => void) | null = null;
  url: string;
  protocols: string[];
  constructor(url: string, protocols: string[]) {
    this.url = url;
    this.protocols = protocols;
    MockSocket.all.push(this);
  }
  send(data: string | ArrayBuffer) { this.sent.push(data); }
  close() { this.closedByClient = true; this.readyState = 3; }
  // Server-side controls
  accept() { this.readyState = 1; this.onopen?.({}); }
  reject(code = 1008) { this.readyState = 3; this.onerror?.({}); this.onclose?.({ code }); }
  result(text: string, isFinal: boolean) {
    this.onmessage?.({ data: JSON.stringify({ type: "Results", is_final: isFinal, speech_final: isFinal, channel_index: [0, 1], channel: { alternatives: [{ transcript: text }] } }) });
  }
  metadataAndClose() {
    this.onmessage?.({ data: JSON.stringify({ type: "Metadata", duration: 1.5, channels: 1 }) });
    this.readyState = 3;
    this.onclose?.({ code: 1000 });
  }
  controls() { return this.sent.filter((item): item is string => typeof item === "string").map((item) => JSON.parse(item).type as string); }
  audioBytes() { return this.sent.filter((item): item is ArrayBuffer => typeof item !== "string").reduce((sum, item) => sum + item.byteLength, 0); }
}
export const mockSocketFactory = (url: string, protocols: string[]) => new MockSocket(url, protocols);

export class MockInput implements AudioInput {
  static opened: MockInput[] = [];
  channelCount: number;
  sampleRate = 16000;
  deviceId: string | null;
  label = "Mock receiver";
  channel: number | null = null;
  channelHistory: (number | null)[] = [];
  stopped = false;
  private pcm: ((pcm: ArrayBuffer) => void) | null = null;
  private ended: (() => void) | null = null;
  constructor(deviceId: string | null, channelCount = 2) {
    this.deviceId = deviceId;
    this.channelCount = channelCount;
    MockInput.opened.push(this);
  }
  async setChannel(channel: number | null) { this.channel = channel; this.channelHistory.push(channel); }
  onPcm(listener: ((pcm: ArrayBuffer) => void) | null) { this.pcm = listener; }
  onEnded(listener: () => void) { this.ended = listener; }
  levels() { return [-20, -40]; }
  async stop() { this.stopped = true; }
  // Emits `seconds` of audio for the selected channel, as the worklet would.
  speak(seconds: number) { if (this.channel !== null && !this.stopped) this.pcm?.(new ArrayBuffer(Math.round(seconds * this.sampleRate) * 2)); }
  unplug() { this.ended?.(); }
}

export type Call = { url: string; body: Record<string, unknown> };
export function mockServer(options: { refuseToken?: string } = {}) {
  const calls: Call[] = [];
  let n = 0;
  const post = async <T,>(url: string, body: unknown): Promise<T> => {
    calls.push({ url, body: body as Record<string, unknown> });
    if (url.endsWith("/token")) {
      if (options.refuseToken) throw new Error(options.refuseToken);
      n += 1;
      return { access_token: `temp-${n}`, expires_in: 30, reservation: `res-${n}`, max_seconds: 240 } as T;
    }
    return {} as T;
  };
  return { calls, post };
}

export const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
