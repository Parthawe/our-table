# Our Table: response to the enhancement brief

Claude, December 1, 2026; revised the same evening after Codex's combined verification. This responds to `handoffs/claude-experience-enhancement-brief.md`. It is a planning document. Nothing here is adopted, and no application code was changed.

## What I checked

- Read the brief, `AGENTS.md`, `handoffs/claude-continuation.md` (current status), decisions D30–D36 in `planning/11-decisions-and-questions.md`, and `handoffs/combined-verification-2026-12-01.md`.
- `origin/main` is still `63de887`. PRs #51–#55 are all open and mergeable.
- Read the reveal, note, save and stopped-state code in `web/src/components/live-encounter.tsx`, the prompts in `web/src/server/live.ts`, the quote checks in `web/src/server/checks.ts`, and the plate store in `web/src/server/plates.ts`, both on `63de887` and in Codex's combined checkout (`/Users/parth/Documents/ChatGPT/our-table-fixes/combined-verification`, five patches uncommitted on `63de887`).
- I did not run the app, a browser or the hardware. Statements about behaviour come from reading code, not from observing it.

## Combined evidence for #51–#55

Codex applied all five patches together in a detached offline checkout without merging. They applied without conflicts, including #51/#52 (both change `live-encounter.tsx`) and #52/#53 (both change `plates.ts`).

| Check | Result (Codex, December 1) |
| --- | --- |
| `npm run check` (lint, types, Node tests, build), provider keys cleared | Passed, 144 tests |
| Contract checker | Passed, 7 fixtures, 47 cases |
| Keepsake and exported-border browser checks | Passed at 390, 760 and 1920 px |
| Keyboard feed check | Passed for 60 fictional dishes, normal and reduced motion |

All API responses were mocked and external requests blocked. This is software evidence only. It says nothing about speech accuracy, room noise, touch reach, venue Wi-Fi, live model latency or quality, or retention decisions. Merging remains Parth's call.

Because the patches combine cleanly, packages 2 and 3 below should be built on main after Parth merges the selected PRs, not on `63de887`.

## Recommendation: three packages, in this order

### 1. Rehearse the merged fixes on the real table (brief items A and B)

Not a code change. After Parth chooses which of #51–#55 to merge, run one fictional encounter on the ViewSonic with both microphones and a phone, then three willing pairs with the paper observation sheet (`planning/30a-observation-sheet.md`).

- **Benefit:** settles what the combined software checks can't: reach, room noise, permissions, QR on venue Wi-Fi, comprehension without staff.
- **Dependencies:** Parth's merges; the screen and receiver; three volunteers.
- **Acceptance:** the hardware checklist in the brief's "Validation" section completes, or each failure is written down with the step where it happened. Nothing is called "validated on hardware" before this run.
- **December 4:** highest impact. It produces the deck's evidence and decides whether packages 2 and 3 still outrank what the test finds.

If the rehearsal shows an input, reach or recovery problem, that problem replaces package 2 or 3.

### 2. Show each storyteller what their partner noticed (E01, narrowed)

**What the code does now.** At the reveal, each seat shows only the trace that seat wrote: the left seat reads "What you noticed in their story" about its own listening response (`seatPanel`, `own = traces.filter(listener_slot === slot)`). What the partner noticed about *your* story sits on the partner's side, turned towards them, or inside a food note you have to open.

Already present: traces are attributed by seat; quotations are checked against the listener's words and demoted to paraphrase when they don't match (`checks.ts:167–175`); the listening layer never redraws the food (D22, `STORY_SYSTEM`).

Gaps found in the code:

- The reveal doesn't show the trace about the viewer's own story, or its explanation.
- Paraphrases have no visible tag at the reveal or in `PersonalNote`; only quotations are marked, by quotation marks.
- `PersonalNote`'s toolbar always says "Personal note · typed live", even for spoken turns.
- Input mode isn't tracked per turn. `typedOnly` is one flag for the whole encounter and flips when someone presses "Type instead", so a turn-level "spoken"/"typed" label would need the mode recorded when each turn finishes. That record would stay in browser memory and not be saved.

**Proposed change (draft):** at the reveal, each seat shows "What they noticed in your story" with its one-line reason, tagged quotation or paraphrase. Fix or remove the input-mode label. No prompt, model call or saved-data change.

**Acceptance matrix** (fictional fish/Maggi encounter; left seat told the fish story, right seat the Maggi story):

| Check | Left seat (fish story) | Right seat (Maggi story) |
| --- | --- | --- |
| Reveal shows the partner's trace about this seat's story | Right seat's detail about the father's sauces | Left seat's detail about the mother staying until the noodles were done |
| Trace reads the right way up at this seat | Yes | Yes |
| Heading names whose noticing it is | "What they noticed in your story" | Same |
| The two parents' details stay separate traces | Not merged into one claim | Same |
| Quotation: exact listener words, in quotation marks | Copied text found in the right seat's response | Copied text found in the left seat's response |
| Failed quote check | Shown as paraphrase, no quotation marks | Same |
| Paraphrase carries a visible tag | Yes | Yes |
| Input mode label | Matches how that turn was actually given, including a switch to "Type instead" mid-encounter, or no label at all | Same |
| Food image | Identical shapes before and after the listening layer appears; no second compose request | Same |
| Opening a food note | Still shows both "You remembered/They remembered" and "What you/they noticed" | Same |
| Reduced motion, keyboard | Trace reachable and readable | Same |

Tests: one component test for which trace each seat receives; extend the existing typed-encounter browser check to assert the trace text per seat and that the plate's shapes don't change. In the three-pair test, ask each person afterwards to point to something their partner noticed. If people can't find it, or say they'd rather see their own response, revert.

- **Dependencies:** selected PRs merged (#51 and #52 change `live-encounter.tsx`); D30's one-thing-at-a-time rule.
- **Decision for Parth:** the partner's trace only, or both traces, at each seat. I'd start with the partner's only.
- **December 4:** medium to high; it is also the clearest frame for the deck (E34).

### 3. Decide what the save step previews and keeps (E03, a product decision)

**What the code does now.** The corner copy discloses storage: "If you both agree, the drawing and short summaries stay here for later pairs… Your full answers are never saved." The record (`toSavedPlate`) keeps the drawing, food names, each memory's summary, the combination explanation, paraphrased traces (exact quotations blanked) and motifs. The precise gaps:

1. The pair agrees without reading the retained text.
2. In corner seating, later pairs see only the dish and food labels (D34), so the stored narrative has no visible use on the table today. The stacked layout's "Meet the two stories" note still reads it.

This is Parth's decision. Neither option below is adopted, and Codex's follow-up doesn't adopt one either.

**Option A: preview, keep the current record.** Before "We both agree", both seats can read, read-only, every string `toSavedPlate` will write after quotation removal, not just the two summaries. Today that is the food labels, both memory summaries, the combination explanation, each trace's text (empty when it was an exact quotation) and explanation, and each motif's reason.

**Option B: keep less.** Save only the drawing, food names with seat, rim and time; the save copy then names exactly that.

**Option C: change nothing before December 4.** The disclosure is accurate; revisit after the rehearsal.

| | A: preview | B: keep less | C: leave as is |
| --- | --- | --- | --- |
| What later pairs could see | Unchanged now; keeps narrative for a future "How it began" (E18) | Dish and food names only, permanently for new plates | Unchanged |
| Consent quality | Pair reads the exact retained text before agreeing | Little personal text left to preview; the dish is the preview | Disclosed but not previewed |
| Screen cost | More text in the save step, against D30's lean table; needs a layout that fits both seats | Shorter copy | None |
| Archive value | Narrative preserved | Narrative lost for new plates; E18 can't work for them | Narrative preserved |
| Stored format | Unchanged | Changes. With #53, `storedPlate` requires two non-empty summaries (`short` is `min(1)`), so new records would fail validation and block the store. Needs a version-2 record or optional fields, and a validator that accepts both versions | Unchanged |
| Existing records | Untouched | Must keep loading as they are. Don't delete, strip or rewrite them; a mixed archive is expected | Untouched |
| Stacked "Meet the two stories" view | Unchanged | Must handle missing summaries (show food names only, or hide the button) | Unchanged |
| #52 contribution index | Unaffected | Compatibility requirement. `savePlate` hashes the normalized output of `toSavedPlate` (id and time removed), so dropping fields changes the fingerprint for the same request. An old request retried after the change would get 409 ("used for a different plate") instead of its saved plate. And because the fingerprint is compared before the removal tombstone, a retry of a removed contribution would also get 409 instead of 410. Either keep the v1 normalization and fingerprint for entries indexed under v1, or store a fingerprint version with each contribution and compare by that version | Unaffected |
| Withdrawal | Staff remove via `/operator` by thumbnail, food names and time; `deletePlate` removes the record, `removeKeepsakesFor` the phone image; the #52 tombstone keeps a hash only. A downloaded phone image can't be recalled | Same procedure, with less personal text to remove; identification still works from the dish, foods and time | Same as A |
| Effort and risk | Small to medium UI; no data change | Medium: schema, validator, migration tests, copy, stacked view | None |

Acceptance, whichever is chosen:

- A: the preview is generated from `toSavedPlate`'s output, not from the on-screen layer, so it shows exactly the retained strings after quotation removal. A test with a quoted trace confirms the quoted words are absent from both the preview and the record, and that the trace's explanation and the motif reasons are present in both. Both seats read it the right way up before either taps "We both agree"; "Keep it just for us" stays available; the dish doesn't change.
- B: a new record holds no summary, explanation, trace or motif-reason text. An existing version-1 store, including the records already on the installation computer, loads unchanged and isn't rewritten. An exact retry across the format change, with the same contribution id and request, returns the plate saved under v1 rather than 409. A retry of a contribution removed under v1 still returns 410 and doesn't recreate the plate. Keepsakes and the earlier-dish grid still pass the combined checks.
- Any option: the save copy names exactly what is kept and who can see it.

Separately, E29 (how long plates stay, who removes them, how a visitor finds theirs) is a team decision needed before real visitors save plates at MoMA, whichever option is chosen.

## Decisions Parth needs to make

1. Which of #51–#55 to merge before the rehearsal (combined software checks passed).
2. Package 2: the partner's trace only, or both traces, at each seat.
3. Package 3: preview (A), keep less (B), or leave it until after the rehearsal (C).
4. E29 retention and withdrawal, before public saving.

## Where each brief item stands

Status is from reading code at `63de887` and the combined checkout; "rehearsal" means it can only be judged on the hardware.

| ID | Status | Note |
| --- | --- | --- |
| E01 | Partial | Attribution and exact-quote checks exist; the storyteller doesn't see the partner's trace at the reveal; paraphrase and input-mode labels are missing or wrong. Package 2. |
| E02 | Partial | "Revise what stayed with you" exists before the reveal (`WaitingPanel`). Hiding a phrase after the reveal is missing. Wait: adds state and possibly a model call. |
| E03 | Partial | Storage is disclosed; the retained text isn't previewed. Package 3 decision. |
| E04 | Partial | Warm-up line, capture notice, Pass and End with confirmations, two-tap Clear the table. No duration claim, correctly. Wait for the rehearsal before changing copy. |
| E05 | Already resolved | "It didn't exist an hour ago" is not in the code; the naming line is "Write its name together on the paper card." |
| E06 | Present | Pass (confirmed: "Passing means no plate for either of you"), End encounter (confirmed), Keep it just for us. Revisit only if the test shows confusion. |
| E07 | Present | "● Recording" sits in the speaking seat's plate; the status bar appears when it needs attention. Rehearsal. |
| E08 | Partial | Speech capture tracks corrections; no confirm step, which matches D30. Wait for observed misrecognition. |
| E09 | Present | "Type instead" during spoken turns. Whether text survives switching is unverified. Rehearsal. |
| E10 | Missing | After a real language test. |
| E11 | Excluded for the sprint | Translation is deferred in the decisions log. |
| E12 | Missing, deliberate | D28 chose the shortest wording. Hypothesis; add only if pairs stall. |
| E13 | Partial | Prompts forbid invented feelings, people and identity. The adopted Q2 still says "reminds you of someone". Test with one non-sentimental fictional memory. |
| E14 | Present in the prompt | "Never force a mixture… an artwork, not a claim about a real recipe." Untested on the listed pairings. |
| E15 | Present | Prompt and D22 keep exact names. |
| E16 | Wait | After stranger tests, as the brief says. |
| E17 | Partial | Labelled food buttons exist; no image hit regions. Rehearsal decides. |
| E18 | Conflicts with D34 | Decide alongside package 3; option B rules it out for new plates. |
| E19 | Partial | A hosted copy returns no plates and shows the fictional example (`api/live/plates/route.ts`). I didn't check the local table with zero saved plates. Include zero, one and many plates in the rehearsal. |
| E20 | Later | |
| E21 | Excluded for the sprint | Deferred in the decisions log. |
| E22 | Partial | Credits in `web/public/rims/README.md`; none on the table. Put them in the deck. |
| E23 | Decision after #51 | Don't add a picker without evidence. |
| E24 | Partial | Operator page shows the keepsake address; #48 fixed narrow-screen QR recovery. Rehearsal on venue Wi-Fi. |
| E25 | Physical design | Team. |
| E26 | Partial | Waiting panel has retry and revise. Rehearsal. |
| E27 | Present | Replay is labelled and reached via `?replay=1`. |
| E28 | Partial | `/operator` documents setup; it isn't an automatic check. Wait. |
| E29 | Missing | Team decision before public saving. |
| E30 | Partial | In-progress words live in React memory only; #52 covers save durability. |
| E31 | Rehearsal | |
| E32 | Partial | Microphone failure offers typing; #55 covers Deepgram startup. Rehearsal. |
| E33 | Present | `planning/30a-observation-sheet.md`. |
| E34 | Not code | Before submission, after package 2 if it lands. |
| E35 | Venue | Team. |

## What should wait until after the sprint

E02 (post-reveal correction), E10 and E11 (language and translation), E16 (new food forms), E18 unless option A is chosen with it in mind, E20, E21, E22 on the table, E23, E28 as an automated check. The brief's "leave out" list stands as written.

## Disagreements with the brief

- E05 is already done in code; it doesn't need a slot.
- E04 as a copy rewrite is premature. The current arrival and ending copy is short and accurate; change it after the rehearsal shows where pairs get stuck.
- On E03 I first recommended keeping less. That treated the copy as inaccurate, which it isn't, and understated the cost to the archive and the stored format. It is now a decision with three options above.
