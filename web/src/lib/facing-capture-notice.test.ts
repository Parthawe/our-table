import test from "node:test";
import assert from "node:assert/strict";
import { captureStatusText } from "./facing-capture-notice.ts";

test("a warm-up with an open meter never claims to be transcribing", () => {
  assert.match(captureStatusText("off", false), /open · not transcribing/);
  assert.equal(captureStatusText("stopping", false), "Finishing transcription…");
});
test("recording and failures are described independently of whose turn glows", () => {
  assert.equal(captureStatusText("recording", true), "Transcribing this answer");
  assert.match(captureStatusText("off", true), /not running/);
  assert.match(captureStatusText("unavailable", true, "Permission denied"), /stopped.*Permission denied/);
  assert.match(captureStatusText("starting", true), /Starting/);
  assert.match(captureStatusText("stopping", true), /Finishing/);
});
