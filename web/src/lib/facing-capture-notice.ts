import type { CaptureState } from "./speech/capture.ts";

export function captureStatusText(state: CaptureState, recorded: boolean, failure?: string) {
  if (failure) return `Transcription stopped. ${failure}`;
  if (state === "recording") return "Transcribing this answer";
  if (state === "starting") return "Starting transcription…";
  if (state === "stopping") return "Finishing transcription…";
  return recorded ? "Transcription is not running" : "Microphone open · not transcribing";
}
