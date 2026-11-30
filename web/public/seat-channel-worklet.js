// Our Table: sends one seat's microphone channel to the page as 16-bit PCM, in ~100 ms chunks.
// Channel -1 means nothing is sent. Runs on the audio thread; nothing is stored here.
class SeatChannel extends AudioWorkletProcessor {
  constructor() {
    super();
    this.channel = -1;
    this.buffer = new Int16Array(Math.round(sampleRate / 10));
    this.count = 0;
    this.port.onmessage = (event) => {
      const message = event.data;
      if (message.type === "channel") {
        this.flush();
        this.channel = message.channel;
        this.port.postMessage({ type: "ack", id: message.id });
      }
    };
  }
  flush() {
    if (!this.count) return;
    const pcm = this.buffer.slice(0, this.count);
    this.count = 0;
    this.port.postMessage({ type: "pcm", pcm: pcm.buffer }, [pcm.buffer]);
  }
  process(inputs) {
    const input = inputs[0];
    if (this.channel < 0 || !input || !input.length) return true;
    const data = input[Math.min(this.channel, input.length - 1)];
    for (let i = 0; i < data.length; i += 1) {
      const sample = Math.max(-1, Math.min(1, data[i]));
      this.buffer[this.count] = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      this.count += 1;
      if (this.count === this.buffer.length) this.flush();
    }
    return true;
  }
}
registerProcessor("seat-channel", SeatChannel);
