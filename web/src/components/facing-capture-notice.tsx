import { captureStatusText } from "../lib/facing-capture-notice";
import type { CaptureState } from "../lib/speech/capture";

export function CaptureNotice({ hosted }: { hosted: boolean }) {
  return <div className="capture-notice">
    <p>Use your microphone?</p>
    <p>The warm-up is not transcribed. Your meal memory, good news and listening answer are transcribed by this browser’s speech service (Google in Chrome). Their text goes to Claude to draw the dish, symbols and words.</p>
    <p>{hosted ? "This online copy saves no plate to a server." : "Only if you both choose Keep it, this table saves the dish, its name, food labels and short story explanations for later pairs. The phone keepsake is a dish image."}</p>
    <p>You can stop listening or continue without the microphone.</p>
  </div>;
}

export function CaptureStatus({ state, failure, recorded, onStop }: {
  state: CaptureState; failure?: string; recorded: boolean; onStop: () => void;
}) {
  return <div className="capture-state">
    <p role={failure ? "alert" : "status"}>{captureStatusText(state, recorded, failure)}</p>
    <button type="button" onClick={onStop}>Stop listening</button>
  </div>;
}
