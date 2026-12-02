# Our Table: final presentation plan

> December 1 written update: three minutes per team, one shared laptop, web-link-accessible materials; slides are optional. See [the current plan/rules](31-three-minute-shared-laptop-plan.md). Older format and credits statements below are historical and must not guide delivery. Existing media has not been rebuilt by this update.

First written November 30, 2026; rewritten December 1 for the team's pitch order (`handoffs/ten-point-plan.md`) and the corner-seating table (D25, D26). This file is the source for the December 4 deck in `presentation/`. It does not submit anything, record clips, or authorize provider calls, publication, or messages to organizers.

The November 30 version (stored-sample `/table` walkthrough, two-connections diagram, MoMA slide, typed-run captures) is in Git history. Its 11-slide deck is replaced.

## Fixed constraints

- Final materials due **Friday December 4, 1 p.m. EST**. Presentations 3–4:30 p.m.
- A slide deck on the theater screen is required. Maximum five minutes, possibly shorter. Our exact slot is unconfirmed; organizers give presentation guidance and order at 11:30 a.m. on December 4.
- Prompt: **Create Connections**.
- Rubric is guidance, not literal scores: concept/prompt interpretation, vision/innovation, creative use of technology, craft/execution, presentation/articulation.

## What exists on December 1

State the work from this list only. Update it with evidence if something changes before December 4.

| Part | State | Evidence |
| --- | --- | --- |
| `/table-mode`, corner seating by default | Built. Each seat's placemat holds its question, words, notes and buttons; the dish is painted inside both plates. | D25; branch stack PRs #16–#19 |
| Five questions | Built. Q1 and Q3 spoken and not recorded; Q2 and Q4 recorded; Q5 on a paper card. | D24 |
| Dish from both meal memories | Built. Claude Haiku 5.5 picks from 17 authored food forms, painted in gouache and coloured pencil. Measured: about 3 s and about $0.0006 per plate. | D22; `design/studies/2026-12-01/plate-library/`; PR #22 |
| Offline demo replay | Built. `/table-mode?replay=1` plays one staged encounter with no keys or network; a recording lives outside Git. | `presentation/backup-run.md` |
| Listening layer and painted rims | Built. Each Q4 answer paints that person's rim; Claude writes each listener's trace. Measured: about 5 s. | D23, D24 |
| Tablecloth that builds up; earlier dishes after naming | Built. Saved only when both seats agree; at most 15 earlier dishes shown. | D24, D26 |
| Typed turns | Working, and used in every deck frame. | `presentation/captures/` |
| Live demo with a volunteer | **Planned, not done.** Not rehearsed on the venue screen. | n/a |
| Testing with pairs of strangers | **Planned, not done.** At least three pairs before Thursday, on the ViewSonic with the DJI mics. | `handoffs/ten-point-plan.md` |

## Story

The team's order:

1. **Open on the finished table.** The cloth holds earlier pairs' drawings; the dish is painted inside both plates.
2. **Rewind.** The five questions; Claude as the third guest listening for what two strangers share; one dish from both meal memories with one line on the link; the rims painting in after "what stayed with you"; the pair naming the dish on paper; the trace left on the table.
3. **Live demo** with a volunteer stranger (planned).
4. **Tradition.** One sentence acknowledging shared meals in art, and what's new: the conversation leaves a physical trace.
5. **Close:** "A table is a conduit with a person at each end."

## Slides (5-minute version)

About 140 words a minute. Spoken text and timings are in each slide's speaker notes in `presentation/build/build_deck.js`. **P** = Parth, **A** = Alfonssette, a proposal.

| # | Slide | Visual | Time | Speaker |
| --- | --- | --- | --- | --- |
| 1 | Our Table | Full-bleed finished table (`t09`), title card in the open area | 0:00–0:20 | P |
| 2 | Rewind: five questions | Q1–Q5 list built in the deck, Q2 and Q4 marked as recorded | 0:20–0:50 | A |
| 3 | Claude is the third guest | Left seat's mat during Q2 (`t02`), turned upright | 0:50–1:15 | P |
| 4 | One dish from both meals | Right seat's mat with the dish (`t06`), the link line, four staged earlier dishes close up (`c02`–`c05`), 3 s and $0.0006 | 1:15–1:45 | A |
| 5 | "What stayed with you" paints the rim | Right plate before and after Q4 (`t04`, `t05`), both traces, 5 s | 1:45–2:15 | P |
| 6 | They name it on paper | Naming step (`t08`); hold up the real card | 2:15–2:30 | A |
| 7 | The table keeps a trace | Open table after naming, two earlier dishes brought over (`t10`) | 2:30–2:55 | P |
| 8 | Live: a stranger sits down | Planned steps, listening-turn mat (`t04`) | 2:55–4:05 | both |
| 9 | Artists have shared meals before | One sentence, our pair's painted dish close up (`c01`) | 4:05–4:25 | A |
| 10 | Close | The conduit line; built / planned-not-done | 4:25–4:45 | P |

The slide 1 frame stays on screen long enough to read; the line "How did it get like this?" moves to slide 2.

### Three-minute version

Skip slide 3 (say "Claude listens as a third guest" on slide 4) and the live demo on slide 8 unless the organizers confirm time. Slides 1, 2, 4, 5, 6, 7, 9, 10 run about 2:35; the shorter wording is in each slide's notes.

### Two-minute version

Slides 1, 4, 5 and 10.

## Demo plan (planned, not done)

- A volunteer from the audience sits at one side of the corner; one of us sits at the other.
- Q2 and Q4 only, kept short; say that Q1 and Q3 are skipped for time. Then the reveal.
- Depends on: the ViewSonic at the venue, the microphones, network, and the Claude key on the demo laptop. None is tested in the room.
- If any part isn't ready, skip slide 8 and say "We'd planned to show it live; here's what it looks like" over slides 4–5. Don't troubleshoot on stage.
- Backup: the offline replay at `/table-mode?replay=1`, or its recording (`presentation/backup-run.md`). The deck itself doesn't embed the video.

## Captures

All app frames are `/table-mode` in corner seating at 1920 × 1080 (close-ups at 2×), recaptured from `main` at `28079a5` after the gouache food repaint, made by `presentation/captures/capture.cjs` against a local dev server with no `web/.env.local`. Every `/api/live/*` request is answered in the browser from `presentation/captures/fixtures.json`; no request reached Claude, MoMA or the plate store, and nothing was spent.

What the fixtures contain:

- **Our pair's turns:** our own two memories and listening answers, as typed for the 30 November run.
- **The dish:** drawn by the app's food library (`web/src/server/food-art.ts`) from forms, colours and positions chosen by hand in `make-fixtures.mts`, and painted by `painted-food.tsx`. It is not a Claude output.
- **The link line** ("A parent's cooking from each side…") is fixture wording, written for the capture.
- **The two traces** reuse the paraphrases Claude wrote in the logged 30 November typed run.
- **The 30 earlier pairs** on the cloth and open table are invented for the capture.

Every slide with an app frame or close-up says it is staged. The plate-library study images are no longer in the deck, because they show the earlier embroidered food. No Pinterest reference image is used.

## Honest-claims check

Run on December 1 against every slide and speaker note.

| Rule | Result |
| --- | --- |
| Don't present staged frames as a live run or a visitor's table | Pass. Each frame is labelled staged; slide 1 adds that the other pairs are invented. |
| Mark the demo and stranger testing as planned, not done | Pass. Slide 8 is labelled "Planned · not yet rehearsed"; slide 10 lists both under "Planned, not done"; the notes say not to claim testing until it has happened. |
| Only measured figures | Pass. Plate about 3 s, listening layer about 5 s, about $0.0006 per plate on Claude Haiku 5.5. No other numbers except the counts of questions (5), food forms (17) and the 15-dish limit, which come from the code and D22/D26. |
| Don't call the fixture dish Claude's work | Pass. Slide 4 notes say the dish and link line are fixture data. The app's own caption in the frames ("Drawn by Claude…") is part of the UI and is covered by the staged label. |
| No "we tested it with people", "visitors felt", "brings people closer" as a result | Pass. The close describes what the table does, not an effect measured on people. |
| No named art precedent without checking | Pass. Slide 9 names none; the notes say to check any example before saying it. |
| Don't use other artists' reference images | Pass. Only app captures, our design studies and the linen background. |

**Limitation to say if asked:** no one outside our team has sat at the table yet. Every frame in the deck is typed and staged.

## Rubric map

| Criterion | Where |
| --- | --- |
| Concept / prompt interpretation | Slides 1–2 (a finished table, then how it got there), 10 |
| Vision / innovation | Slides 5, 7, 9 (listening paints the plate and leaves a trace) |
| Creative use of technology | Slides 3–5 (Claude as third guest, the authored food library, measured speed and cost) |
| Craft / execution | Slides 1, 4–7 (painted settings, physical card), 8 if the demo runs |
| Presentation / articulation | One example pair throughout, one live moment, planned work stated as planned |

## Rehearsal checklist, December 4 morning

Before 10 a.m.:

- [ ] Confirm which build is on the demo laptop (`git log -1`) and that `/table-mode` opens in corner seating.
- [ ] If the demo stays in: one full encounter on the venue screen with the microphones, within the ledger cap and only if decided.
- [ ] Open the deck from the exported file you will submit, check that Caveat renders (or use the PDF).
- [ ] Check stills for keys, tokens, URL bars and notifications.
- [ ] Paper card and pen in the bag.
- [ ] Two timed run-throughs of each version, aloud. Cut words, not speed, if over.
- [ ] Decide who clicks and the handover phrase for each slide.

At 11:30 guidance:

- [ ] Write down our exact slot length and order. Choose the 5-, 3- or 2-minute version.
- [ ] Ask whether a laptop can drive the theater screen and whether a volunteer may come up. If not, drop slide 8.

## Submission checklist, 1 p.m. cutoff

Open questions for organizers:

- **Question:** required file format (PDF, PPTX, Keynote, Google Slides link)?
- **Question:** delivery route (upload form, Discord, email, shared drive)?
- **Question:** will our deck run from an organizer machine or from our laptop?

Before submitting:

- [ ] Set an internal cutoff of 12:15 p.m.
- [ ] Final deck exported in the required format, plus the PDF copy.
- [ ] Update slide 10 and the "What exists" table if stranger testing or the demo happened, with what actually happened.
- [ ] No participant data, transcripts, keys, tokens or `.env` contents in any file.
- [ ] Spoken script re-read against the honest-claims check.
- [ ] Parth or Alfonssette submits. This plan doesn't authorize anyone else to send it.

## Not decided here

- Whether the live demo runs; that depends on the room, the hardware and the 11:30 guidance.
- The name we write on our own card. Don't invent one for the slides.
- Which art precedent, if any, to name on slide 9.
