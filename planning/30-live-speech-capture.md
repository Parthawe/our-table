# Live speech capture

November 30, 2026. Built and tested offline only. No Deepgram account, key, or request was used. Speech stays off until `DEEPGRAM_API_KEY` is in `web/.env.local`; without it the app is exactly the typed flow.

## Deepgram facts this relies on

Official pages read November 30, 2026. None shows a last-updated date.

| Fact | Source |
| --- | --- |
| Streaming endpoint `wss://api.deepgram.com/v1/listen`; Results carry `is_final`, `speech_final`, `from_finalize`, `channel.alternatives[0].transcript`; Metadata carries `duration`. | [Live audio reference](https://developers.deepgram.com/reference/speech-to-text/listen-streaming) |
| `model=nova-3&language=multi` streams with code-switching across 55 languages; recommended `endpointing=100`; `language_hint` repeats and works only with `language=multi`. | [Multilingual code-switching](https://developers.deepgram.com/docs/multilingual-code-switching) |
| `mip_opt_out=true` excludes a request from the Model Improvement Program; such data is kept only as long as needed to process it. No pricing effect is stated. | [Model Improvement Partnership Program](https://developers.deepgram.com/docs/the-deepgram-model-improvement-partnership-program) |
| `{"type":"Finalize"}` flushes buffered audio. A `from_finalize: true` result is typical but not guaranteed when little audio remains. | [Finalize](https://developers.deepgram.com/docs/finalize) |
| `{"type":"CloseStream"}`: the server processes remaining audio, sends final results, then Metadata, then closes. | [Close stream](https://developers.deepgram.com/docs/close-stream) |
| `{"type":"KeepAlive"}` every 3 to 5 seconds; with no audio or KeepAlive for 10 seconds the stream closes (NET-0001). | [Keep alive](https://developers.deepgram.com/docs/keep-alive) |
| `multichannel=true` returns one result per channel with `channel_index`; channels share no context. Per-channel billing isn't stated. | [Multichannel](https://developers.deepgram.com/docs/multichannel) |
| Raw audio needs `encoding` and `sample_rate`; `linear16` is 16-bit signed little-endian PCM. | [Encoding](https://developers.deepgram.com/docs/encoding), [Sample rate](https://developers.deepgram.com/docs/sample-rate) |
| `POST https://api.deepgram.com/v1/auth/grant` with `Authorization: Token <key>` returns `access_token` (JWT) and `expires_in`. `ttl_seconds` defaults to 30, maximum 3600. The key needs **Member or higher** permission (otherwise 403). The token has `usage:write` for `/listen` and can't use management APIs. It only needs to be valid when the WebSocket connects. | [Grant reference](https://developers.deepgram.com/reference/auth/tokens/grant), [Token-based authentication](https://developers.deepgram.com/guides/fundamentals/token-based-authentication) |
| Browsers can't set an Authorization header, so client-side WebSockets authenticate with `Sec-WebSocket-Protocol: token, <API key>`. | [Using the Sec-WebSocket-Protocol](https://developers.deepgram.com/docs/using-the-sec-websocket-protocol) |

Not documented on any page read: the subprotocol form for a temporary JWT. The current JS SDK (v5, generated) passes caller-supplied protocols through and builds none itself. The app tries `["bearer", <token>]` first and then the documented `["token", <token>]`, both with the same 30-second token. The first live test settles which one Deepgram accepts.

## Transport

Browser to Deepgram directly, authenticated by a 30-second token from the local server. The permanent key stays in the server process; it appears only in the grant request header. A server-side WebSocket relay would need a custom Node server outside Next's route handlers, which this app doesn't have.

Per turn: the browser asks `POST /api/live/speech/token` (which reserves the turn's worst case, then calls the grant endpoint), opens one stream, sends only the active seat's channel as 16-bit PCM, and on Done sends Finalize then CloseStream and waits for Deepgram to close. Every `is_final` segment that arrives before the close becomes part of the turn. If the close doesn't arrive within 5 seconds the stream is closed anyway and the person sees "Some of the last words may be missing. Check the text before Done." Then `POST /api/live/speech/settle` records the seconds.

Parameters: `model=nova-3, language=multi, encoding=linear16, sample_rate=<audio context rate>, channels=1, interim_results=true, smart_format=true, endpointing=100, mip_opt_out=true`. No diarization, no keyterms, no `utterance_end_ms`. Endpointing only shapes captions; a turn ends only on Done.

## Microphones

One `getUserMedia` stream from the selected input (`channelCount: { ideal: 2 }`, echo cancellation, noise suppression and auto gain off so stereo isn't folded to mono). A `ChannelSplitterNode` feeds one level meter per channel. An AudioWorklet (`web/public/seat-channel-worklet.js`) converts only the active seat's channel to PCM. Left seat is channel 1, right seat channel 2; "Swap seats" reverses that. A one-channel input carries both seats and the setup says so.

The device and swap are chosen once on the notice screen ("Check microphones") and remembered in this browser. The check is local: nothing is recorded or sent. A chosen device is opened with `exact`, so a missing receiver shows "Microphone unavailable" instead of falling back to the built-in mic. The warm-up never opens the microphone.

The DJI Mic 2 split (stereo) mode was not checked against DJI's documentation in this session, and no physical receiver was tested.

## Capture states and exits

The status line shows the real state with a symbol: Microphone off, Starting microphone…, Recording, Recording interrupted, Microphone unavailable, Stopping recording…. "Stop recording" stays available while starting or recording; "Resume recording" restarts the same turn and keeps what was heard.

Capture stops (stream closed, every track stopped, audio context closed) after listening B (before the waiting screen, shown as "Stopping recording…"), on Pass, End encounter, Start over, Next pair, the idle return, Type instead, any failure, and unmount.

## Budget

`web/src/server/speech-ledger.ts`, file `web/.data/deepgram-ledger.json`, separate from the Claude ledger. Cumulative $2 cap (can be lowered with `OUR_TABLE_DEEPGRAM_BUDGET_USD`, never raised). Rate $0.02 per minute, the planning allowance until the opted-out tariff is confirmed. Each turn reserves 4 minutes ($0.08) before its token is issued; the stream stops sending at 4 minutes. Settling charges the longer of the browser's streamed seconds and the server's wall-clock time since the reservation, capped at the reservation. A stream that never settles stays fully reserved. When a full turn no longer fits, the token route returns 402 and the encounter switches to typing. $2 covers about 25 turns at the full reservation, and more as reservations settle at actual length.

## Fallback

"Type instead" during any recorded turn switches the rest of the encounter to typing and carries over the words already heard. A refused or missing microphone, a refused token, a failed connection, a dropped stream, or an exhausted allowance does the same automatically, with a line saying which one happened. Typed mode is unchanged and is the default when no key is set.

## What Parth must do to switch it on

1. In the Deepgram project for the pilot, create a key with **Member** (or higher) permission. The earlier plan suggested a `usage:write`-only key; that is not enough, because the grant endpoint requires Member.
2. Confirm the opted-out (`mip_opt_out=true`) tariff and the balance/auto-reload status, as already planned. If the tariff is above $0.02/minute, `RATE_PER_MINUTE` in `web/src/server/speech-ledger.ts` must be raised before use.
3. Add `DEEPGRAM_API_KEY=<key>` to `web/.env.local` and restart the app. Never put it in a `NEXT_PUBLIC_` variable.
4. Put the DJI receiver in split (stereo) mode, plug it in, open `/table-mode`, Continue to the notice screen, press "Check microphones", choose the receiver, and confirm each seat's meter moves only for its own speaker. Use "Swap seats" if they're reversed.
5. Run one short consented team test (this is the first paid Deepgram call, and needs Parth's separate go-ahead under the current instructions). Check: which auth subprotocol connects, captions appear, Done keeps the last words, and the ledger entry looks right.

## Tested only with mocks

Everything about Deepgram: the token grant (stubbed fetch), the WebSocket (scripted mock), auth subprotocols, Results/Metadata parsing, Finalize/CloseStream draining, dropped connections. The microphone (fake input): channel selection, swap, mono, permission refusal, unplug. Budget reservation and settling (temporary ledger files). The stage-to-capture rule for every exit.

Not tested at all: a real browser microphone, the AudioWorklet and level meters, the DJI receiver's channel layout, Deepgram's actual responses, latency, accuracy on food names, and the Permissions-Policy prompt flow on the table display. The header values were checked in a local dev server.
