# Experience review, December 1

Walked on December 1, 2026, screen by screen, against Parth's two clean-table mockups (`output/mockups/parth-clean-table*.webp`), decisions D20–D32, and his standing notes: the table never moves, text readable and lean, nothing hidden or overflowing, a way forward on every screen, white space that makes sense.

No application code was changed. This file is the only committed change.

## What was tested

- **Build under review.** A local scratch branch from `origin/main` (`b8d25b0`) with the open PRs merged in order: #34 `claude/clean-table`, #33 `claude/page-curation-87f6d4`, #35 `claude/dish-grid`. The one conflict in `live-encounter.tsx` was resolved as briefed: `<EarlierFeed plates={others} />` kept, candle and `{endControls}` dropped from `.corner-shared`. The scratch branch was not pushed.
- **Server.** `npm run dev` on Node 22.14 with `ANTHROPIC_API_KEY`, `DEEPGRAM_API_KEY` and `MOMA_API_TOKEN` set to empty in the command, and plates, ledgers and keepsakes pointed at a scratch folder. `web/.env.local` was not read. No paid calls were made.
- **Browser.** Playwright (`playwright-core` in `web/`) driving headless Chromium.
- **Runs.**
  - `/table-mode?replay=1` at 1920×1080 and 1280×800, every stage (19 per size).
  - A live typed encounter at both sizes with `/api/live/status`, `compose`, `story` and `GET /api/live/plates` mocked through `page.route`, using the fixtures in `web/src/lib/replay.ts`. `POST /api/live/plates` and `/api/live/plates/keep` went to the local server so a real keepsake was made.
  - Pass, End encounter → Start again, Next pair (hold and confirm), Keep it just for us, Claude not connected, a compose error, no earlier plates, and the idle return (`?idle=20`).
  - A spoken turn with a fake recognizer, `--use-fake-ui-for-media-stream --use-fake-device-for-media-stream`, and a status reporting `speech.browser: true`.
  - The home page, `/replay`, `/k/<code>` (at 1920, 1280 and a 390×844 phone), a missing keepsake code, and the 404 page.
  - The dish grid after naming: drag, wheel, tap a whole dish, tap a cut dish, tap the newest dish.
- Positions, overflow, font sizes and scroll offsets below come from the DOM (`getBoundingClientRect`, `scrollHeight`, computed styles, `document.scrollingElement`), not from eyeballing.
- Screenshots are in `output/experience-review/` (git-ignored). The round "N" button in the bottom-left of every table screenshot is the Next.js dev indicator. It does not appear in a production build.

## What holds

- **The table never moves.** In every stage of both replays and every live run, seat A's plate is at (23, 214) and seat B's at (674, 643), both 414 px, at 1920×1080. At 1280×800 they are at (20, 167) and (511, 476), both 305 px. Drag, wheel and tap on the dish grid left both plates where they were.
- **The page never scrolls.** `scrollWidth × scrollHeight` equals the viewport on every screen, `scrollX`/`scrollY` stayed 0, and wheeling over the grid or over a setting did not move the page.
- **Every stopped state has a way forward.** Incomplete and Ended show Start again in both plates. The Next pair hold-and-confirm cleared the table.
- **Pages.** The home page and the phone keepsake page are clean (`page-home-1920.png`, `page-keepsake-390.png`).
- **No errors.** There were no console errors or page errors in any run.

## Issues, most harmful first

### 1. The QR code gives the pair someone else's dish

- **Screen.** Saved, with the QR code (`live-1920-16-saved-qr.png`), and the phone page it opens (`page-keepsake-390.png`).
- **What's wrong.** The pair made crisp fish, coconut–tomato sauce, Maggi and peas. The keepsake page shows yellow dal and steamed rice, which is the newest earlier pair's dish from the grid. `savePlate()` captures the image with `document.querySelector(".seat-b .plate-art, .live-plate")` (`live-encounter.tsx:242`). A selector list returns whichever match comes first in document order. The grid's dishes are `.live-plate` SVGs placed before seat B, so the first grid dish wins. On the merged build this happens whenever the table has any earlier plates. Running that same selector on the saved screen returned `Earlier pair's dish: Yellow dal · Steamed rice`.
- **Why it matters.** The keepsake is the last thing each person takes home, and it is wrong for every pair after the first. It also puts an earlier pair's dish on a stranger's phone. Those pairs agreed to leave it on the table, not to have it handed out.
- **Fix.** Capture from `.seat-b .plate-art` alone, or render the dish from `plate.shapes` off-screen, so the image cannot depend on what else is on the table. Add a test that compares the kept image's source with the current plate.

### 2. One tap on Pass ends the encounter for both people

- **Screen.** Any recorded turn (`live-1920-04-meal-a-typed.png`), then `live-1920-30-passed.png`.
- **What's wrong.** Pass is a small underlined link (36×40 px) right beside the textarea. On seat A it sits at the far end of the band, near the corner. One tap goes straight to "This plate needs both voices" with no confirmation. The only option after that is Start again, which also wipes the other person's memory. End encounter asks "End this encounter?", but Pass, which has the same effect, does not.
- **Why it matters.** A visitor who taps Pass to skip their own turn, or taps it by accident while typing, ends the encounter for both. Nothing tells them that is what Pass does.
- **Fix.** Confirm in the band ("Passing means no plate for either of you. Pass / Keep going"), the same way End encounter does. Or let Pass return the person to their turn instead of ending it.

### 3. The two newest earlier dishes can never be seen

- **Screen.** The dish grid after naming (`live-1920-16-saved-qr.png`, `replay-1920-17.png`).
- **What's wrong.** At rest, the newest dish (dal and rice) has its box at (133, 298), 414 px, which is under seat A's setting. `elementFromPoint` at its centre returns `seat-panel seat-a`. The second newest (dumplings) is at (594, 511), below the bottom fade, so it is fully transparent. The stream is clamped at rest, so dragging or wheeling toward the top-right cannot bring either one out. Tapping the newest dish programmatically did not move it. What shows is a faded sliver of the newest dish beside seat A's plate (x 440–540). That is the ghost plate next to the setting in the screenshots. In the replay, the first scripted tap lands on the hidden dumplings dish, so its label renders where no one can see it, and `replay-1920-17.png` looks the same as the frame before it.
- **Why it matters.** The most recent pairs are the ones a visitor might have watched sit down, and they are the two that never appear. The ghost sliver beside seat A is the kind of half-visible element Parth has asked to remove. In Parth's mockup, the first column of dishes sits whole, just right of seat A's setting.
- **Fix.** Anchor the lattice so the first cells in order are the ones where the whole plate shows, or let the rest position start at the first whole cell. Also allow `reveal()` to move to a negative offset. Check in Playwright that dish 0 is fully visible at rest.

### 4. The words are smaller than the mockup, and the consent choice is lopsided

- **Screen.** Reveal, naming, the save question and saved (`replay-1920-10.png`, `live-1920-15-share-question.png`).
- **What's wrong.** Measured at 1920×1080:
  - The detail the partner noticed (`.trace-words`) is 17 px Caveat, which reads smaller than the 17 px Arial around it. In the mockup the same line is about 1.7 times larger, roughly 29 px at this width, estimated from its width per character.
  - Band headings ("Your shared plate") are 24 px against about 36 px in the mockup.
  - "Keep it just for us" is 14.9 px text on a 33 px-tall underlined link. "We both agree" is an 18 px green pill. On seat A the decline link sits on the plate's outer rim at x 40–55, partly off the plate.
  - Buttons inside the plate are 41 px tall, below the usual 44 px touch minimum.
  - The operator controls are 12 px on 28 px.
- **Why it matters.** The noticed detail is the line the whole listening turn exists to produce, and it is the hardest text on the table to read. The save decision steers toward sharing: the button that keeps the plate private is the small one.
- **Fix.**
  - Raise `.trace-words` to about 28 px and band headings to about 34 px. This matches the mockup and still fits the band at 1920.
  - Make the two save buttons the same size and weight, one above the other inside the plate.
  - Set in-plate buttons to at least 44 px tall.
  - Show the dish grid only after the save decision (see 7).

### 5. "Meet an earlier plate" opens a broken view on seat A

- **Screen.** Saved, then Meet an earlier plate on seat A (`live-1920-22-meet-earlier.png`, `live-1280-22-meet-earlier.png`).
- **What's wrong.** The button opens the old browse view (Newer plate / Older plate / Select this earlier plate / a thumbnail strip / Back to our plate) inside seat A's band. The band's content is 938 px deep in a 422 px box. "Older plate", "Select this earlier plate" and "Back to our plate" sit off the left edge of the screen, at x = −23, −134 and −497. The thumbnail strip is 810 px wide in a 170 px box. The grid already shows the same plates on the open table.
- **Why it matters.** Seat A's person sees a broken screen and has no visible way back to their plate. The button duplicates what the grid already does, so it also adds noise to the end screen.
- **Fix.** Remove "Meet an earlier plate" in corner seating, since the grid replaces it. If browsing stories is wanted, tapping a grid dish could open its two stories in the tapping seat's band.

### 6. Seat A's band runs into the screen edge and is too short for writing

- **Screen.** Every stage with words in seat A (`replay-1920-02.png`, `live-1920-05-meal-a-long.png`, `replay-1920-11.png`).
- **What's wrong.** Seat A's words box runs from y 802 to 1080, the bottom edge of the screen, with no margin. The notice text's last line stops about 10 px from the edge. The textarea's far border sits on the edge, and the note's Close link is at y 1030–1078. Measured along the line, seat A's band is 278 px long; seat B's is 380 px wide. Seat A's lines therefore hold three or four words. A longer answer scrolls inside a three-row textarea with no visible scrollbar, and the start of the answer disappears.
- **Why it matters.** The corner where seat A's band ends is where the two people's elbows meet, and text there is the hardest to read. The person writing can't see what they've written so far. The corner controls keep a 32 px inset from the screen edge; seat A's band has none.
- **Fix.**
  - End seat A's band 32 px before the bottom edge.
  - Use the depth seat A has instead: the band is up to 324 px deep toward the person. Give seat A's textarea more rows (six) and seat B's fewer, so both show about the same number of words.
  - Show a thin scroll cue when the words overflow.

### 7. After naming, the save question shares the screen with ten moving dishes

- **Screen.** The save question (`replay-1920-14.png`, `live-1920-15-share-question.png`).
- **What's wrong.** The grid fades in when the pair presses "We've named it", while "Leave your plate on the table?" is still open. Ten earlier dishes, each the size of the person's own plate, fill the top two-thirds of the screen at the moment of consent.
- **Why it matters.** It is the one decision on the table that is about consent, and it now has the most competing visual weight. It also shows earlier pairs' plates to a pair who may be about to keep theirs private, before they have chosen.
- **Fix.** Bring the grid in after the save choice, whether they agree or keep it private. D26 says "after naming", so this needs Parth's word. Recording it as D33 would settle it.

### 8. After saving, the plate is empty and the way forward takes two buttons

- **Screen.** Saved (`live-1920-16-saved-qr.png`), then Finish (`live-1920-23-finished.png`).
- **What's wrong.** Once the pair agrees, the plate holds the dish and no button. The band offers "Meet an earlier plate" and "Finish". Finish then puts "Clear the table" in the plate. D31 lists Clear the table as the plate's last button. Finish is an extra step whose only job is to reveal it.
- **Why it matters.** The pair has to read two different "we're done" buttons in two places. Finish sounds final, then the table asks again.
- **Fix.** After the save choice, put "Clear the table" in the plate straight away and drop Finish. The 3-minute idle return still covers pairs who walk away.

### 9. At 1280×800 the corner layout breaks

- **Screen.** All later stages at 1280×800 (`replay-1280-10.png`, `live-1280-16-saved-qr.png`).
- **What's wrong.**
  - Seat A's text runs off the left edge at reveal (food buttons at x = −54) and after saving (the note at x = −87, "Scan to keep your dish" at x = −91). It also runs below the bottom edge (to y 841 of 800), inside a band that scrolls 431/311.
  - Seat A's QR code is cut by the left edge, with about 25 px showing, so it cannot be scanned.
  - Seat B's band runs to x 1280, with no margin.
  - In-plate buttons are 13.4 px on 30 px, and "Keep it just for us" is 11 px on 24 px.
  - The replay label and Next pair overlap the bottom of seat B's words.
- **Why it matters.** The table is 1920×1080, but the hosted Render link (D21) and any laptop rehearsal run at sizes like this. Anyone judging from a laptop sees a broken seat A and a QR they can't scan.
- **Fix.**
  - Below about 1600×900, scale the whole corner layout from one size variable (plate size from `min(vw, vh)`) instead of letting the band shrink while the content stays the same size.
  - Keep the QR inside the visible band.
  - Add a 1280×800 pass to the Playwright checks.

### 10. The copy promises the tablecloth, but nothing appears there

- **Screen.** The listening turn (`live-1920-08-listening-a.png`): "The detail you choose goes on the tablecloth."
- **What's wrong.** D32 hides earlier pairs' cloth objects in corner seating (`.live-encounter.corner-mode > .cloth-traces { display: none }`). The story motifs (pan, spoon, steam) are not rendered anywhere in corner seating either: `seatPanel` shows only `own.map(traceView)`. Nothing the listener says appears on the cloth.
- **Why it matters.** The listening turn is the piece's central exchange. The hint tells people what their words will become, and it is now not true.
- **Fix.** Change the hint to say where the detail does go, for example "The detail you choose stays beside your plate." Or bring back one drawn motif per seat beside the trace line. The corner band's hint is at `live-encounter.tsx:391`; the side-by-side copy at line 358 says the same.

### 11. Notes describe each person to themselves in the third person

- **Screen.** A tapped food note (`live-1920-13-note-b.png`, `replay-1920-11.png`) and the reveal band (`replay-1920-10.png`).
- **What's wrong.** The right seat taps Vegetable Maggi, their own food, and reads "From the right seat's story: The right seat remembers a mother's vegetable Maggi…". The trace block adds "Left seat's story / Noticed by the right seat · paraphrase". "Paraphrase" is a data label, not visitor language.
- **Why it matters.** It reads like a record about the person, not a note to them, and it adds three lines of labels to a band Parth wants lean (D30).
- **Fix.** In the tapping seat's band, write in the second person ("You remembered…", "What they noticed"). Drop the wording tag. Keep the attribution to one short line.

### 12. A failed plate still says it is being made

- **Screen.** Compose error (`live-1920-42-compose-error.png`).
- **What's wrong.** The plate heading stays "Your plate is being made". Under it, at about 12 px, it reads "Claude took too long to answer. Nothing was charged." The retry is a white secondary button. The bands are empty.
- **Why it matters.** The large words contradict the small ones, and the way forward is the least prominent thing on the plate.
- **Fix.** On error, change the plate heading ("The plate didn't come through"), make "Try again" the primary button, and offer Start again in the band.

### 13. `/replay` has no way out, and the finished replay just stops

- **Screen.** `/replay` (`page-replay-page-1920.png`) and the last replay frame (`replay-1920-19.png`).
- **What's wrong.** `leaveReplay()` removes `?replay` from the URL. `/replay` has no such parameter, so both Next pair and Escape reload `/replay`. After Next pair, the URL was still `/replay` and the replay label was still showing. When the replay ends, the only sign is " · finished" added to a 12 px grey label. The table then sits on the last frame.
- **Why it matters.** `/replay` is the page meant for the public GitHub Pages copy. A viewer has no way back to the home page, and an unattended replay never restarts.
- **Fix.** On `/replay`, make Next pair go to `/`, or restart the replay. When the replay finishes, show a plate button such as "Watch again", or loop after a pause.

### 14. The recording cue is far from the person speaking

- **Screen.** A spoken turn (`speech-02-meal-a-interim.png`).
- **What's wrong.** While a turn records, the only "● Recording" cue is the status line in the bottom-right corner, around (1810, 1010). That is outside both bands: below and to the right of seat B's words (which end at x 1642, y 875), and about 1,500 px from seat A's.
- **Why it matters.** The notice says only answers are recorded. People should be able to see, where they are looking, when the microphone is live and when it stops.
- **Fix.** Put a small red dot and "Recording" next to Done inside the speaker's plate, or at the top of their caption box. Keep the corner line for the operator.

### 15. The idle warning sits on seat B's plate and faces only seat B

- **Screen.** Idle countdown (`live-1920-45-idle-banner.png`).
- **What's wrong.** The banner is a dark bar at (668–1253, 1007–1060), on top of the lower edge of seat B's plate (674–1088 × 643–1057). It is not rotated for seat A, and its dark fill is the only dark block on the table.
- **Why it matters.** It covers the setting the table promises never changes, and seat A can't read it.
- **Fix.** Show the countdown in both bands, each rotated for its seat, in the table's green on white.

### 16. The keepsake page's edges

- **Screen.** `page-k-missing-1920.png` and `page-keepsake-390.png`.
- **What's wrong.** A removed or mistyped code returns "This dish isn't here." as unstyled monospace text on white, with no link. On the working page, the PNG's off-white square shows against the knit background around the round plate.
- **Why it matters.** The phone page is the only part of the piece people take away. A table cleared by staff turns a saved link into a bare error.
- **Fix.** Give the missing-code response the keepsake page's style, with one line ("This dish is no longer kept at the table"). Export the dish on a transparent background, or crop it to the plate circle.

### 17. Operator controls: small, misaligned, and present when there's nothing to end

- **Screen.** Bottom-right on every screen (`replay-1920-01.png`, `live-1920-30-passed.png`, `live-1920-36-next-pair-confirm.png`).
- **What's wrong.**
  - "End encounter" and "Next pair" sit at different heights (tops at y 1032 and 1027), at 12 px on 28 px.
  - End encounter shows on the warm-up and on the incomplete screen, where there is nothing to end.
  - The Next pair confirmation card runs into seat B's band: its buttons start at x 1569 and the band runs to x 1642, so the card cuts "When they finish, ask one question ab…".
- **Why it matters.** These are the controls staff use under pressure. Visitors also see "End encounter" on a screen that has already ended.
- **Fix.** Align both controls on one baseline. Hide End encounter on warm-up, incomplete and ended. Anchor the Next pair confirmation above the controls so it clears seat B's band, which ends at x 1642.

### 18. A spoken turn can stay on "Starting…" with Done disabled

- **Screen.** A spoken turn.
- **What's wrong.** `browserRecognition()` in `lib/speech/browser-recognition.ts` prefers the unprefixed `window.SpeechRecognition` over `webkitSpeechRecognition`. In headless Chromium the unprefixed recognizer never fired `onstart`, so the turn stayed in `starting` with Done disabled and no timeout. Pass and Type instead still worked. After the harness replaced both names, the spoken flow worked:
  - live captions;
  - "Nothing was heard for this turn yet" with Resume recording;
  - Type instead;
  - the microphone stopping after the second listening turn.
- **Why it matters.** Real Chrome normally reports an error rather than hanging, so this may only affect headless runs. If the recognizer ever fails to start on the table's machine, though, the person has no visible reason why Done is disabled.
- **Fix.** Add a start timeout of about 5 seconds that falls back to typing, with the existing "Speech-to-text stopped" message.

### 19. The decision log no longer matches the table

- **What's wrong.**
  - D20 keeps a candle at a fixed position. #33 removed it, and the mockups have none.
  - D26 says tapping a dish slides it to the corner and enlarges it, up to four at once. #35 shows a label on the dish instead.
  - D30 says the side area shows one thing at a time. The reveal band shows a heading, the trace, two label lines and four food buttons.
- **Why it matters.** The next session will read D20–D32 as the spec and may put these back.
- **Fix.** Add D33 recording Parth's December 1 mockup choices: no candle, the label-on-tap grid, and whatever he decides for issue 7.

## Smaller copy notes

- Incomplete and ended screens say "Start over to try again" next to a button that says "Start again". Use one phrase.
- "No plate is claimed." reads as system language. "No plate this time." is plainer.
- The replay's saved line ("Both agreed. In a live encounter the plate would now stay on this table… This replay saves nothing.") and "In a live encounter, a code to keep your dish on your phone appears here." add two sentences to a lean band. The replay label already says it is a replay.
- With Claude not connected (`live-1920-41-no-claude-notice.png`), Begin is greyed in both plates with no reason given in the bands. The reason only appears at 14 px in the operator corner. A visitor sees a dead button.

## Screenshot index

| Prefix | Contents |
| --- | --- |
| `replay-1920-01` … `19`, `replay-1280-01` … `19` | Every replay stage, in order: warm-up, notice, meal A, meal B, good news, listening A, listening B, being made, ready, reveal, note, naming, save question, saving, saved, two grid taps, finished. |
| `live-1920-01` … `24`, `live-1280-01` … `24` | Mocked live typed encounter, including a long answer (`05`), seat B's note (`13`), QR (`16`), grid drag, wheel and taps (`17`–`21`), Meet an earlier plate (`22`), Finish (`23`) and Clear the table (`24`). |
| `live-1920-30` … `45` | Pass, Start again, End encounter, Next pair, Keep it just for us, Claude not connected, compose error, no earlier plates, idle banner. |
| `speech-01` … `11` | Spoken turns with the fake recognizer. |
| `page-*` | Home, `/replay`, keepsake (desktop, laptop, phone), missing keepsake, 404. |
