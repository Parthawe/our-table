# Venue audio and noise plan

November 30, 2026. Planning only. Nothing here buys equipment, connects Deepgram, enables capture, or sends anything to organizers. Every purchase needs Parth's approval; hardware is outside the approved $5 pilot usage budget. Read with [installation and operations](09-installation-and-operations.md), [kickoff decisions](23-kickoff-decisions-and-next-steps.md), [interface capture states](../design/interface-spec.md), and [provider choice](26-provider-choice-and-cost.md).

## The problem

The December 3–4 demo is in the Cullman Education Building theater, shared with other teams. Expect overlapping talk, applause, PA announcements, and other teams' demo audio. A laptop's built-in microphone or a long-range conference microphone will pick up that room as readily as the person speaking. The fix is distance: put a directional microphone close to the active speaker's mouth and keep every other microphone closed.

The turn structure already helps. Only one seat speaks at a time, and each turn ends with Done. Audio handling should follow that: only the active seat's input is open and streamed.

## Decisions for Parth

1. Which microphone setup to test first (recommendation below).
2. Whether to buy anything, and which item. Nothing is bought until Parth says so.
3. Whether a local-only level check is allowed after Begin, or the level check stays operator-only before the pair sits (current interface rule).
4. Whether the December 3 noise test may send team-voice audio to Deepgram. Part A of the protocol needs no provider; Part B does, and needs a separate connection approval.

## 1. Microphone options

### Comparison

| Setup | Fit for a loud room | Fit with explicit turns | Practical concerns |
| --- | --- | --- | --- |
| **A. One shared boundary or conference mic** on the table between the seats | Weak. Built to cover a room; "long range" is advertised as a feature. Will capture neighbors and the PA. | Simple: one device, always the active input. Gating by turn still works in software. | Lowest effort; likely the worst transcripts in this venue. Use only if the room turns out quiet. |
| **B. One handheld dynamic USB mic passed between seats** | Good. Cardioid dynamic capsules held a few centimetres from the mouth reject distant sound. | Strong: the mic is the turn. Whoever holds it speaks; Done passes it. Only one device to select. | Needs a cable long enough to reach both seats, or a short desk stand placed in front of the active seat. Handling noise when passed. Wipe between pairs. |
| **C. Two handheld dynamic USB mics, one per seat** on short desk stands | Good, as B. | Software opens only the active seat's device; the other stays closed. | Two USB ports; two devices to map. Both mics stay physically live, so seat mapping must be verified each morning. |
| **D. Two-transmitter clip-on wireless kit with USB-C receiver**, split mode (one transmitter per stereo channel) | Good when clipped near the collar or placed close on a small stand. Omni capsules pick up more room than a handheld dynamic held close. | One USB device, two channels: left channel = left seat, right channel = right seat. Stream only the active seat's channel, or send both and use Deepgram `multichannel`. | Clipping on visitors' clothing is intrusive for a short encounter; for the demo with Parth and Alfonssette it is fine. Batteries and pairing. Browser stereo capture needs testing (see section 2). |
| Headset (USB) | Very good isolation. | Works like C. | Hygiene and fitting time per pair; looks clinical at a dinner table. Not recommended. |

### Recommendation

1. **Test first with what we already own.** Run Part A of the protocol on December 3 with the laptop's built-in mic and any USB mic or earbuds the team has. If the margin passes, buy nothing.
2. **If that fails, setup B with one handheld dynamic USB mic** is the cheapest robust option and matches the turn ritual: the person speaking holds the mic. A second identical mic turns it into setup C if passing proves awkward.
3. **Setup D** is the better choice if Parth wants hands free and one USB device. Keep it for the presenters' demo rather than visitors.
4. **Do not buy a boundary/conference mic** for this venue.

### Specific models (prices checked, not quotes)

Prices below were read from retailer and manufacturer listings surfaced by a web search on **November 30, 2026**, in USD before tax. They vary by retailer, color, bundle, and sale, and several listings showed stock limits. Reconfirm on the retailer page before Parth decides. These are not quotes and nothing has been ordered.

| Model | Type | Connection | Price seen Nov 30, 2026 | Source |
| --- | --- | --- | --- | --- |
| Samson Q2U | Handheld cardioid dynamic | USB and XLR | $99.99 at Best Buy and Sweetwater (recording pack); $69.99 sale at Full Compass | [Best Buy](https://bestbuy.com/site/6361715.p), [Sweetwater](https://www.sweetwater.com/store/detail/Q2UPack), [Full Compass](https://www.fullcompass.com/prod/142987-samson-q2u-recordingpack-usb-xlr-handheld-dynamic-microphone-recording-pack) |
| Audio-Technica ATR2100x-USB | Handheld cardioid dynamic | USB-C and XLR | About $79 at several US retailers, some sold out; manufacturer product page for specs | [Audio-Technica](https://www.audio-technica.com/en-us/atr2100x-usb), [B&H](https://www.bhphotovideo.com/c/product/1507757-REG/), [Focus Camera](https://www.focuscamera.com/audio-technica-atr2100-usb-cardioid-dynamic-usb-xlr-microphone-1.html/print) |
| RØDE Wireless Micro (USB-C) | Two clip-on transmitters, one USB-C receiver; merged or split mode | USB-C | $99 announced by RØDE; $99.99 at Best Buy; $86 at B&H and Sweetwater | [RØDE product](https://rode.com/en-us/products/wireless-micro), [RØDE price note](https://rode.com/en-ee/about/news-info/wireless-micro-colour-your-story), [split mode](https://help.rode.com/hc/en-us/articles/13248546986127-Understanding-the-merged-and-split-modes-for-the-Wireless-Micro-Camera-Receiver), [B&H](https://www.bhphotovideo.com/c/product/1849609-REG/rode_wimicroc_wireless_micro_2_person_ultracompact.html) |
| Shure MV7+ | Desk cardioid dynamic, built-in processing | USB-C and XLR | Launched at $279; $269.99 at Best Buy | [Shure launch](https://www.shure.com/en-ASIA/newsroom/shure-empowers-content-creators-with-next-level-recording-and-streaming-equipment-introducing-the-new-mv7-microphone), [Best Buy](https://www.bestbuy.com/site/product/6576379.p) |
| Movo MC1000 (for contrast; not recommended) | Boundary conference mic, advertised 20-foot range | USB | $38.95 Best Buy, $49.95 Target | [Target](https://www.target.com/p/movo-mc1000-conference-usb-microphone-long-range-desktop-mic/-/A-92272220), [Best Buy](https://www.bestbuy.com/product/movo-mc1000-conference-usb-microphone-long-range-desktop-mic/J2VCQQRZ34) |

RØDE's help article documents split mode for the Wireless Micro camera receiver. Its product page says the USB-C receiver can deliver stereo or dual-mono to a computer. Confirm on the actual unit that split mode reaches the browser as two separate channels before relying on setup D.

The MV7+ costs about three times a Q2U or ATR2100x and its advantage here is unproven. Leave it out unless one is already available.

## 2. Software measures

None of this is implemented. The current app blocks the microphone by response policy; changing that requires the separately authorized live slice (see [handoff, stage 3](../handoffs/claude-continuation.md)).

### Capture constraints

Request audio with explicit constraints and read back what the browser applied:

```js
const stream = await navigator.mediaDevices.getUserMedia({
  audio: {
    deviceId: { exact: seatDeviceId },   // from the seat map below
    channelCount: 1,                     // setups B and C; 2 for setup D split mode
    noiseSuppression: true,
    echoCancellation: true,              // no speakers are planned; see note
    autoGainControl: false,
  },
});
const applied = stream.getAudioTracks()[0].getSettings();
```

- `noiseSuppression`, `echoCancellation`, and `autoGainControl` are hints unless wrapped in `exact`; a browser may ignore them. Check `navigator.mediaDevices.getSupportedConstraints()` and log `getSettings()` for the operator. MDN notes `noiseSuppression` is not Baseline across browsers. ([MediaTrackConstraints](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints), [noiseSuppression](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/noiseSuppression), [getSettings](https://developer.mozilla.org/en-US/docs/Web/API/MediaStreamTrack/getSettings))
- **Noise suppression on.** Browser suppression reduces steady noise (air handling, hum); it does little for nearby voices. The close directional mic does that work. Compare on vs. off in Part A; keep whichever gives cleaner food names, since suppression can also clip consonants.
- **Auto gain off** in a loud room. AGC raises the room between words and between turns. Set gain once on the device during the check. Revisit if levels vary too much between people.
- **Echo cancellation** only matters if the table plays audio. Nothing plays now. For setup D, test whether it forces mono; if stereo arrives downmixed, turn echo cancellation off and retest.
- **Device selection by ID.** `deviceId` values are stable per origin across sessions, so the operator can store the chosen IDs once per machine. Device labels are only visible after permission has been granted, so selection happens in the operator check, not in front of visitors. ([deviceId](https://developer.mozilla.org/en-US/docs/Web/API/MediaTrackConstraints/deviceId), [W3C Media Capture and Streams](https://www.w3.org/TR/mediacapture-streams/))

### Seat-to-device map

Store one record per machine, set on the operator route:

| Field | Setup B | Setup C | Setup D |
| --- | --- | --- | --- |
| Left seat (A) | handheld device ID | left mic device ID | receiver ID, channel 0 |
| Right seat (B) | same device ID | right mic device ID | receiver ID, channel 1 |
| Checked at | time of the last operator check | | |

Rules:

- Open the active seat's input when its turn starts and stop its tracks on Done, Pass, Stop recording, or End. The inactive seat is never open in setups B and C.
- In setup D both channels arrive on one track. Split them with a `ChannelSplitterNode` and send only the active channel, or send both with Deepgram `multichannel=true` and keep only the active channel's transcript. Sending only the active channel halves the billed audio and avoids storing the other person's background talk.
- A/B attribution still comes from the active turn, as [provider choice](26-provider-choice-and-cost.md) already says. The map only decides which input is open.
- If a mapped device is missing (unplugged, renamed), show "Microphone unavailable" to the operator and do not fall back to the system default device silently.

### Input-level check

The interface rule is that the warm-up is never captured. Keep it that way: no level check during "What did you eat today?".

Default (fits current rules): **operator check before the pair sits.**

1. Operator route opens each seat's input in turn.
2. 5 seconds of room with nobody at the table: record the noise floor.
3. Operator speaks a sample sentence at the seat, mic at its intended distance: record the speech level.
4. Show both values and the margin, plus a pass/fail. Stop all tracks. Return the table to the warm-up "Microphone off" state.

Measure with a Web Audio `AnalyserNode` and `getFloatTimeDomainData()`, computing RMS in dBFS on the device only. Nothing is recorded, buffered beyond the analyser window, or sent. ([getFloatTimeDomainData](https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode/getFloatTimeDomainData), [visualizations guide](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Visualizations_with_Web_Audio_API))

Provisional thresholds, to be replaced by what Part A measures: speech RMS at least 15 dB above the room floor, and speech peaks below −3 dBFS (no clipping). These starting numbers are assumptions, not measured values.

Optional, needs Parth's decision: a **local-only check after Begin** ("Say hello into the microphone. This isn't recorded or sent."), shown before the first meal prompt. It would catch a quiet speaker or a changed room, but it adds a step and the capture notice currently says recording starts at Begin.

During capture, show a small level indicator next to "Recording" for the active seat only, so the pair can see the mic hears them.

### Deepgram settings relevant to noise

Not connected. Settings to try once a live trial is approved:

- `model=nova-3&language=multi`, as chosen in [provider choice](26-provider-choice-and-cost.md).
- **Keyterms.** Visitors' food names can't be known in advance. Keep a short fixed list (Maggi, plus the team's own dishes) and add names mid-stream only if the pipeline later supports it. Keyterm prompting works with Nova-3 multilingual; repeat the `keyterm` parameter per term, up to 500 tokens; costs $0.0013/minute extra per [provider choice](26-provider-choice-and-cost.md). Mid-stream updates use a Configure message. ([Keyterm](https://developers.deepgram.com/docs/keyterm), [Configure](https://developers.deepgram.com/docs/configure))
- **Do not end turns on silence.** Endpointing finalizes segments after a silence gap (default 10 ms) and noise can delay or break it. Turns end only on Done, followed by Finalize and draining final results, as already planned. `utterance_end_ms` (1000 ms or more, requires `interim_results=true`) is based on word timings and ignores non-speech noise, so use it only for caption display, never to advance a turn. ([Endpointing](https://developers.deepgram.com/docs/endpointing), [Utterance End](https://developers.deepgram.com/docs/utterance-end), [Finalize](https://developers.deepgram.com/docs/finalize))
- **`multichannel` and `channels`** only for setup D when both channels are sent; each result carries `channel_index`. ([Multichannel](https://developers.deepgram.com/docs/multichannel), [Channels](https://developers.deepgram.com/docs/channels), [Live audio reference](https://developers.deepgram.com/reference/speech-to-text/listen-streaming))
- **No diarization.** Seat identity comes from the turn, not voice separation ([when to use multichannel vs diarization](https://developers.deepgram.com/docs/multichannel-vs-diarization)).
- `mip_opt_out=true` as already proposed.

The Deepgram pages reviewed for this plan do not document a server-side noise-reduction option. Noise handling is our job: microphone choice, distance, and gating.

## 3. Failure path: switch to typed turns

`/live` runs the same encounter with typed turns (left seat, right seat, Done, Pass, End) and sends typed text to Claude with the microphone off. It exists in local commit `e11a2d5` on `main` in the shared checkout; on November 30 that commit was not yet on `origin/main`. Its state lives in one browser tab and starts at the warm-up.

### When to switch

- **Before Begin:** the operator check fails on both seats, or the device is missing. Run the whole pair on typed turns from the start. Nothing is lost.
- **During a turn:** the active seat's level indicator shows no speech, captions stay empty or wrong for a sustained stretch, or the pair says it isn't working. The operator (or the pair, via a visible control) chooses "Type instead".
- Never switch silently, and never fill a turn with a guess from a bad transcript.

### What must be true for a mid-encounter switch

Input mode belongs to each turn, not to the page. When the live voice slice is built, it should share the encounter state with typed mode so that switching keeps completed turns, keeps the current turn's seat and question, and records `input: "speech" | "typed"` on each turn. The current `/live` cannot receive turns from another page. Until that is built, a mid-encounter failure means starting the typed encounter fresh, and the copy must say so.

### Screen copy (proposed)

When switching before or between turns, once the shared state exists:

> **The room is too loud for the microphone.**
> Let's type the rest. You'll keep the same turns, and what you've already shared is kept.
> Microphone off
> [Type instead] [Try the microphone again]

When the current turn had started:

> **We couldn't hear the left seat clearly.**
> Type your meal memory instead. Say it to your partner first, then type it here.

Until mid-encounter switching exists:

> **The microphone isn't working in this room.**
> Let's start again by typing. You'll take the same turns. Nothing from the microphone was kept.
> [Start typing]

The last sentence is only true if partial audio and transcripts are discarded on switch. The typed notice in `/live` already tells people their words go to Claude and the microphone stays off; keep that. Do not say "nothing was saved" unless the implementation actually discards the partial turn.

## 4. Noise test protocol for December 3

Run it in the actual theater spot, at the time of day closest to the demo, with the room as busy as it gets. About 30 minutes. Team voices only (Parth and Alfonssette), with both agreeing to it.

### Part A: levels only (no provider, no recording)

1. Set up the table, seats, and the mic setup under test at intended distances.
2. Operator check (section 2) for each seat: noise floor, speech level, margin, peaks. Note the numbers by hand or in a local log with no audio.
3. Repeat with `noiseSuppression` on and off.
4. Repeat once while another team is demoing or the PA is in use, if that happens.
5. If testing several setups, repeat steps 2–4 for each.

Pass for Part A: provisional thresholds from section 2 met on both seats in the busiest condition observed.

### Part B: transcription (only with a separate approval to connect Deepgram)

Each person reads these at the seat, with the other seat's mic closed, at normal conversational volume:

1. "My mother used to put vegetables in my Maggi."
2. "Fish in a coconut and tomato sauce, every Sunday."
3. Five dish names from your own family, in the language you'd say them in.
4. A shared list, each person saying all of it: biryani, jollof rice, pozole, bibimbap, pão de queijo, sinigang, dal makhani, injera, pierogi, mole.
5. One 30-second free-form meal memory.
6. While one person reads line 4, the other talks normally at the inactive seat (tests leakage).

Record per line: the final transcript, whether each food name is right or recognizable, and any inserted words from the room or the other seat.

Pass for Part B (proposed criteria, to be agreed):

- At least 8 of 10 shared-list names and at least 4 of 5 family dish names recognizable in final transcripts, for each person.
- Lines 1 and 2 correct in meaning.
- No words from the other seat or the room in the active seat's transcript during line 6.
- If one person passes and the other doesn't, treat it as a fail for the setup: both voices must work.

Cost: roughly 10 minutes of audio. At the planning allowance of $0.02/minute that is about $0.20 from the $5 pilot budget, plus keyterm add-on if used. Count it in the budget ledger.

### Data handling

- Do not keep raw recordings. If audio must be kept for comparison, store it on the operator laptop outside the repository (for example `~/OurTable-noise-test/`), and delete it after the decision.
- Never commit audio or raw transcripts. Commit only a short results note: setup, room condition, level numbers, counts of recognized names, pass/fail.

### Decision after the test

- Part A and B pass with what we own: use it.
- Part A fails with what we own: Parth decides on buying setup B or D, then retest.
- Part B fails on any setup: use typed turns for the demo and say so in the presentation. Do not present typed output as speech.

## 5. Midweek update: equipment request

Ready for Parth to paste into the December 2 update after confirming the bracketed items. Not sent.

> **Equipment and setup for Our Table.** Two people sit side by side at one shared screen and take spoken turns, so our main risk in the theater is background noise. We'll bring our own laptop and a close-talk USB microphone [model, if bought], and we can fall back to typed turns if the room is too loud. We'd like: (1) a table about [width, confirm against display] wide with two chairs side by side, placed as far as practical from the PA speakers and from other teams' audio; (2) two to three power outlets at the table; (3) a stable internet connection that allows outbound HTTPS and secure WebSocket traffic on port 443, wired Ethernet if available, plus the Wi-Fi details for backup; (4) a display: ideally a horizontal touchscreen of [size], otherwise a monitor we can connect over HDMI or USB-C, and the theater screen for our deck; (5) about 45 minutes of setup at the table and 20 minutes for a sound check on December 3, before the room is at full volume. We don't need any audio played through the theater system. Could you confirm what of this is available?

### Questions to ask organizers

1. Where in the theater will our table be, and how close to the PA and other teams' demos?
2. Will PA announcements or other teams' audio play during demonstrations and judging?
3. Can we sound-check on December 3, and at what time is the room typically busiest?
4. Is there a horizontal touchscreen or any monitor we can use, with which size, ports, and approved orientation?
5. Is the internet wired or Wi-Fi only, and are WebSocket connections to external services allowed?
6. How many outlets are at a demo table, and are extension cords allowed?
7. Will judges or public visitors interact with the table, or will we demonstrate it ourselves?
8. Are there rules about recording voices in the theater, even for team members only?
9. How much setup time is available before presentations on December 4?

## What this plan does not settle

Final microphone purchase, the post-Begin level check, the Part B approval, and the interface copy all wait for Parth. The thresholds are starting points, not measurements. No equipment, venue position, or network access has been confirmed by organizers.
