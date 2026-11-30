import { rmsDbfs } from "./channels.ts";
import type { AudioInput } from "./capture.ts";
import type { SocketLike } from "./turn-stream.ts";

// Browser implementation of AudioInput: one getUserMedia stream (stereo when the receiver is in
// split mode), a ChannelSplitter feeding one level meter per channel, and an AudioWorklet that
// emits the selected channel as 16-bit PCM. Not unit-tested; it needs a real browser and device.

export async function openBrowserInput(deviceId: string | null): Promise<AudioInput> {
  const media = await navigator.mediaDevices.getUserMedia({
    audio: {
      // A chosen device is required exactly, so an unplugged receiver fails instead of falling back.
      ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      channelCount: { ideal: 2 },
      // Browser voice processing can fold stereo to mono; the clip-on mics sit close, so it's off.
      echoCancellation: false, noiseSuppression: false, autoGainControl: false,
    },
    video: false,
  });
  const track = media.getAudioTracks()[0];
  let context: AudioContext | null = null;
  try {
    context = new AudioContext();
    await context.audioWorklet.addModule("/seat-channel-worklet.js");
    const settings = track.getSettings();
    const channelCount = Math.max(1, Math.min(2, settings.channelCount ?? 2));
    const source = context.createMediaStreamSource(media);
    const splitter = context.createChannelSplitter(2);
    source.connect(splitter);
    const analysers = Array.from({ length: channelCount }, (_, index) => {
      const analyser = context!.createAnalyser();
      analyser.fftSize = 2048;
      splitter.connect(analyser, index);
      return analyser;
    });
    const worklet = new AudioWorkletNode(context, "seat-channel", {
      numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
      channelCount: 2, channelCountMode: "explicit", channelInterpretation: "discrete",
    });
    source.connect(worklet);
    // The worklet must be pulled by the graph to run; a muted gain keeps it silent.
    const mute = context.createGain();
    mute.gain.value = 0;
    worklet.connect(mute).connect(context.destination);
    if (context.state === "suspended") await context.resume().catch(() => undefined);

    let pcmListener: ((pcm: ArrayBuffer) => void) | null = null;
    let nextAck = 0;
    const acks = new Map<number, () => void>();
    worklet.port.onmessage = (event) => {
      const message = event.data as { type: string; pcm?: ArrayBuffer; id?: number };
      if (message.type === "pcm" && message.pcm) pcmListener?.(message.pcm);
      if (message.type === "ack" && message.id !== undefined) { acks.get(message.id)?.(); acks.delete(message.id); }
    };
    const buffer = new Float32Array(2048);
    const ctx = context;
    let stopped = false;
    return {
      channelCount, sampleRate: ctx.sampleRate, deviceId: settings.deviceId ?? deviceId, label: track.label,
      setChannel(channel) {
        if (stopped) return Promise.resolve();
        const id = (nextAck += 1);
        return new Promise<void>((resolve) => {
          const timer = setTimeout(() => { acks.delete(id); resolve(); }, 500);
          acks.set(id, () => { clearTimeout(timer); resolve(); });
          worklet.port.postMessage({ type: "channel", channel: channel ?? -1, id });
        });
      },
      onPcm(listener) { pcmListener = listener; },
      onEnded(listener) { track.addEventListener("ended", () => { if (!stopped) listener(); }); },
      levels() {
        return analysers.map((analyser) => { analyser.getFloatTimeDomainData(buffer); return rmsDbfs(buffer); });
      },
      async stop() {
        if (stopped) return;
        stopped = true;
        pcmListener = null;
        worklet.port.onmessage = null;
        media.getTracks().forEach((item) => item.stop());
        await ctx.close().catch(() => undefined);
      },
    };
  } catch (error) {
    media.getTracks().forEach((item) => item.stop());
    await context?.close().catch(() => undefined);
    throw error;
  }
}

export async function listInputs() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === "audioinput" && device.deviceId)
    .map((device, index) => ({ id: device.deviceId, label: device.label || `Microphone ${index + 1}` }));
}

export const browserSocket = (url: string, protocols: string[]) => new WebSocket(url, protocols) as unknown as SocketLike;
