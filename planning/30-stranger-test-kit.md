# Stranger test kit

December 1, 2026. For Parth and Alfonssette to run Our Table with at least three pairs of real strangers before Thursday, December 4. Print [30a-observation-sheet.md](30a-observation-sheet.md) once per pair.

Every statement about the app below was checked against `web/src/components/live-encounter.tsx`, `web/src/components/speech-capture.tsx` and `web/src/lib/speech/capture.ts` on branch `claude/earlier-dish-lanes` (commit `2b117e8`). If the app changes before a test, re-check the consent script against the notice screen.

## Before the first pair

**Go-ahead.** Each pair makes live Claude calls (one for the plate, one for the listening layer; about one cent per encounter on Haiku 5.5, per `handoffs/hosted-live.md`). If `DEEPGRAM_API_KEY` is set, each of the four recorded turns also reserves up to $0.08 of Deepgram time. The project instructions currently say no paid calls, so Parth confirms the go-ahead before the first pair.

**Who counts as a pair.** Two adults who have not met before. They don't need to know anything about the project. Don't take their names. Because the project is private for now (D19), ask them not to post photos or descriptions.

**Roles.** One operator (reads the script, handles failures, keeps time). One observer (fills in the sheet, says nothing during the encounter). With only one of you, the operator also observes and writes timings afterwards from clock times noted on the sheet.

### Hardware

| Item | Check |
| --- | --- |
| ViewSonic TD2465 | Lying flat at a table corner. Left seat along the left edge, right seat along the bottom edge (D25). Mac connected by video and the display's USB touch connection. |
| App | `cd web && npm run dev -- --port 3100`, then Chrome at `http://127.0.0.1:3100/table-mode`. Corner seating is the default; if the status bar offers "Corner seating", tap it. Put Chrome in full screen. |
| DJI Mic 2 | Two transmitters charged, receiver plugged into the Mac, receiver in split (stereo) mode so the left seat arrives on channel 1 and the right seat on channel 2. This mode was not checked against DJI's documentation (planning/30), so the meter check below is the real test. Clip placement and noise: see [27-venue-audio-and-noise.md](27-venue-audio-and-noise.md) sections 1 and 4. |
| Keyboard | A wireless keyboard within reach of the corner. "Type instead" and every failure fallback need one. Tap a text field once during setup to see whether macOS shows an on-screen keyboard on this display; don't assume it does. |
| Paper | Naming cards (at least two per pair, in case of a restart), two pens that work on the card stock, the printed observation sheet, and a phone or watch for timing. |
| Status bar | Shows the Claude model and allowance left. With Deepgram it also shows the speech allowance. Write both down before each pair. |

### Mic check

Which engine runs depends on the server: Deepgram if `DEEPGRAM_API_KEY` is set, otherwise Chrome's built-in speech recognition. The notice screen's wording tells you which one is active.

**With Deepgram.** Tap Continue to reach the notice screen. In the shared corner area, tap "Check microphones", choose the DJI receiver as the input, and have each person speak in turn. Only that seat's meter should move. Use "Swap seats" if they're reversed, then "Close check". If the screen says the input arrives as one channel, the receiver isn't in split mode. The check only reads levels; nothing is recorded or sent. The chosen input and swap setting are remembered in this browser, so do a full check with the team before the pair arrives, then a ten-second "say your name" check once they're clipped in.

**With Chrome's speech recognition.** There is no meter check on screen. Chrome asks for microphone permission the first time a recorded turn starts, so do a full team run beforehand and allow the microphone for `127.0.0.1:3100` in a way that persists. Set the Mac's sound input (and Chrome's microphone setting) to the DJI receiver. In this mode the app uses one input and cannot keep the two seats apart: whoever speaks during a turn is transcribed into that turn.

### Touch check

From each seat, seated, without leaning in:

1. Tap Continue, then Begin. Tap Done, Pass and "Type instead" on that seat's own placemat (use a team run; End encounter afterwards).
2. Tap a food name after a reveal; it should open the note on the side that tapped. Tap Close.
3. After naming, tap an earlier dish on the open table: it should slide to the corner and enlarge. Tap it again to send it back.
4. Hold "Next pair" for 1.5 seconds; the confirm should appear. Tap "Keep this pair".
5. Rest a forearm or sleeve on the screen edge while tapping a button. Note any stray taps, scrolling or zoom. If the page zooms, reload it (this returns the table to the warm-up).

Clear the table with Next pair before the pair sits down.

## Consent script

Read this aloud once both people are seated, before tapping Continue. Read the paragraph that matches the active engine. It describes only what the app does.

> Thanks for sitting down. You'll answer five short questions together at this table. Two are spoken and not recorded: what you ate today, and something good that happened recently. Two are recorded: a meal that reminds you of someone, and one detail from your partner's story that stayed with you. The last one you answer by writing a name on a paper card.
>
> *(Deepgram)* During each recorded turn, only that person's microphone is sent to Deepgram, a speech-to-text service, with its model-improvement program turned off.
>
> *(Chrome speech)* During each recorded turn, this browser listens through the microphone, and Chrome sends the audio to Google to turn it into text. It can pick up both of your voices.
>
> The text is sent to Claude, Anthropic's AI model, which draws one dish from both of your meal memories and writes a few notes around it. Recording stops after the second detail. You'll see the words on screen as you speak, and you can correct a word before you press Done.
>
> Nothing is saved unless you both agree at the end. If you do, this computer keeps the drawing, the food names, short paraphrases of your stories and the details you noticed, so later pairs at this table can see them. Your full answers and exact quotes aren't kept, and nothing is published online. If you change your mind later, tell us and we'll remove it.
>
> You can pass on any question or stop at any time. Passing means no dish is made, and that's fine.
>
> We'll take notes on how the table works and time each step. We won't write down your stories, and we won't photograph or record you. At the end we'll ask you two or three questions. Is that all right?

Wait for a clear yes from both. If either hesitates, offer typed mode (tap "Type instead" at the first recorded turn; the microphone turns off for the rest of the encounter) or thank them and stop.

Things not to say: that the audio or text is deleted by Deepgram, Google or Anthropic, or how long they keep it (the app makes no such promise); that the plate will appear at MoMA; that typing keeps anything away from Claude (typed words go to Claude too).

If test plates are saved, they stay on the cloth for later pairs, including at the venue unless someone removes them at `/operator`. Decide before the first pair whether test plates will be removed before December 3, and tell the pair that.

## Running each pair

### The operator's job

- Read the consent script, tap Continue, then step back out of both people's line of sight. The screen gives every instruction; the operator doesn't read questions aloud or explain them.
- Keep time (table below) from a clock, not by watching the screen over their shoulders.
- Step in only for a hardware or app failure, if they ask a direct question, or if either person looks uncomfortable.
- After the encounter, run the debrief, then hold Next pair and confirm.

### What not to help with

Don't do any of these, even when a pair stalls. A stall is a finding.

- Suggesting a food, a person or a memory, or rephrasing a question.
- Telling them to look at each other, or to ask the listener's question.
- Pointing at Claude's one-line link under the plate, or at the listening notes.
- Telling them which food came from whom.
- Telling them to name the dish together, or what to write.
- Pointing them to the earlier dishes on the table, or to MoMA.
- Telling them whether to save the plate.

If they ask "what do we do now?", answer with "Whatever the table says" once. Note it on the sheet.

### Timing to record

Write the clock time (mm:ss from Continue) at each boundary. The durations come later.

| Step | Starts | Ends |
| --- | --- | --- |
| Warm-up (Q1) | Pair sees the first question | Tap Continue |
| Notice and mic check | Notice screen | Tap Begin |
| Q2, left seat | Begin | Left seat taps Done |
| Q2, right seat (includes the listener's question) | Left seat's Done | Right seat taps Done |
| Q3, good news | Right seat's Done | Tap "We've both shared" |
| Q4, left seat | "We've both shared" | Left seat taps Done |
| Q4, right seat | Left seat's Done | Right seat taps Done |
| Wait | Right seat's Done | "See our plate" appears |
| Reveal | Tap "See our plate" | Tap "Name our plate" |
| Naming (Q5) | "Name our plate" | Tap "We've named our plate" |
| Save decision | Save question appears | Tap "Both of us agree" or "Keep it just for us" |
| Exploring | Save decision | They stop touching the table or tap Finish |

The adopted pacing target is about six minutes for the core encounter, excluding exploring. It has never been measured with strangers; these timings are the first real numbers. The plate is drawn during Q3, so if Q3 runs short the wait gets longer: note both.

One thing to watch in the timings: the listener's question after each Q2 is asked after the speaker taps Done, and by then the next recorded turn has started. With Deepgram, the listener's own microphone is the one now open, so their question can end up at the start of their own meal memory. With Chrome speech, both the question and the answer can. Note whether it happens and whether they correct it.

## What to observe

The sheet has a box for each. The right column says which item of the ten-point plan (`handoffs/ten-point-plan.md`) the observation tests and which of the five rubric categories (concept, innovation, technology, craft, articulation; see planning/11) it informs.

| Observation | What counts | Tests |
| --- | --- | --- |
| Talking to each other or to the screen | Where their eyes and bodies point during Q2, Q3 and Q4. Mark roughly: mostly each other, mixed, mostly screen. | The core idea (the AI makes their connection visible, not the centre); concept, craft |
| The listener's question | Did the listener ask one question after each Q2? Was it about the person, as prompted? | Question set; concept |
| Recognising both foods | At the reveal, does each person find their own food, and their partner's, without help? Any words like "that's mine" or "that's your…"? | The dish carries both people; technology, craft |
| Reading the one-line link | Do they read the sentence under the plate (lips moving, pointing, reading it aloud, reacting)? | Claude's reasoning in one sentence; articulation |
| Naming together | Who holds the pen? Do they discuss the name, or does one person write? | Naming together; concept |
| Exploring earlier dishes | Do they tap any earlier dishes without prompting? How many? Do they open the stories? | Tablecloth as the hero; innovation |
| Confusing moments | Any pause over 5 seconds, a question to the operator, a wrong button, reading the same text twice. Note the screen and the words they used. | Craft |
| Latency | The wait time, and whether they noticed it (looking at the operator, asking if it's broken). | Planning for latency; technology |
| Mic and touch problems | Missed or misheard words, a meter that didn't move, a "Recording interrupted" state, taps that didn't register, accidental taps. | Technology, craft |

## Debrief

Ask both together, after Finish and before Next pair. Write their answers in their words, briefly. Stop after three questions.

1. "What do you know about each other now that you didn't when you sat down?"
2. "Point to something on the dish. Whose is it, and how did it get there?"
3. "Was there a moment you weren't sure what to do, or felt you were talking to the table instead of each other?"

## Log after each pair

Fill this in within ten minutes of the pair leaving, while it's fresh. Keep it in a local file, not a shared Doc, and leave out anything from their stories.

```text
Pair #:            Date / time:            Engine: Deepgram / Chrome speech / typed
Operator:          Observer:
Consent: both yes / typed only / stopped
Allowance before → after: Claude $___ → $___   Speech $___ → $___
Core time (Continue → named): __:__    Wait: __ s    Exploring: __:__
Plate: revealed / retried / failed      Saved: yes / no
Worked:
  -
Broke or confused (screen, what happened, how often):
  -
Fix to try before the next pair (one at most, small):
  -
Fix to consider after all pairs:
  -
```

Between pairs, make at most one small fix, and only one that can't break the flow (copy, a size, a timing). Anything larger waits until all three pairs are done, so the three runs can be compared (D13: a stable MVP first).

After the last pair, write one summary: the three core times and wait times, which observations held for all three pairs, and the two or three fixes that matter most for December 4.

## Failure plan

The rule for every failure: tell the pair plainly what happened, never pretend a failed step worked, and write the time and screen on the sheet.

| Failure | What you'll see | What to do |
| --- | --- | --- |
| Claude not connected before the pair starts | Begin is disabled and the notice screen says live mode needs `ANTHROPIC_API_KEY`; or the allowance shows $0.00 | Don't seat the pair for a live run. Fix the key or allowance, or reschedule. |
| Plate or listening layer fails during the wait | "It couldn't be made" with "Try the plate again" or "Try the listening layer again" | Retry once. If it fails again, tap End encounter, tell them the dish couldn't be drawn, and still run the debrief. If the replay backup is ready (being built in another session), show it and say it's an earlier run, not theirs. |
| Claude flags the memories for review | "Claude flagged this" with "Revise the meal memories" | Let them choose: revise (this sends the memories again) or End encounter. Don't revise for them. |
| A microphone stops mid-turn | The app switches to typing on its own with a line saying why (microphone unavailable, speech-to-text stopped, or allowance used up), keeping the words heard so far | Hand over the keyboard. The rest of the encounter is typed. |
| Captions are wrong or empty | Words missing or garbled; "Recording interrupted" | First try "Resume recording" (keeps what was heard) or "Correct a word". If it keeps failing, tap "Type instead". |
| Both seats' words in one turn (Chrome speech) | The partner's question or comments in the captions | Let the speaker use "Correct a word" if they want to. Log it. |
| Touch stops responding | Taps do nothing | Use the keyboard: Tab to a button, Enter to press it (Next pair also confirms with Enter). Then check the display's USB touch connection. |
| The page reloads or Chrome crashes | Table back at the warm-up | State lives in the browser tab; the encounter is gone and nothing was saved. Ask whether they want to start again; use a fresh naming card. |
| A person wants to stop | | Tap End encounter (and confirm). Nothing is saved. Thank them. Don't debrief unless they offer. |

"Next pair" (hold 1.5 seconds, then confirm) clears the table from any state. Pass during Q2 or Q4 ends the encounter with no plate.

## What this kit doesn't cover

- Recruiting: where to find strangers is up to Parth and Alfonssette.
- The noise test at the venue: [27-venue-audio-and-noise.md](27-venue-audio-and-noise.md) section 4.
- The hosted Render copy: these tests run locally. The hosted copy saves no plates and skips the save question (`handoffs/hosted-live.md`).
- The replay backup: built in another session; add its exact steps here once it exists.
