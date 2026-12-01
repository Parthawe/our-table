# Submission checklist: deadline Friday, December 4, 1 p.m. EST

Written December 1, 2026 (evening), against `main` at `b8d25b0` (PR #31 merged). Three design PRs are open and not yet on `main`: #33 (page curation), #34 (clean table, D32) and #35 (dish grid). Everything below that depends on "the final look" waits for those three.

This file supersedes the to-do table in `handoffs/launch-plan.md`. Nothing here has been posted, sent or submitted.

## What the organisers ask for

From the repository's own record. "Kickoff" means the user-supplied November 30 kickoff transcript, which `planning/23-kickoff-decisions-and-next-steps.md` treats as organiser statements with known transcription errors. "Guide" means the Participant Guide as reviewed in `planning/17-organizer-guide-review.md`.

| Requirement | Source | Confirmed? |
| --- | --- | --- |
| Submit final materials by **Friday December 4, 1 p.m. EST**. The guide schedules "working lunch and project submission" 12:15–1:00. | Kickoff; guide | Time confirmed by kickoff. **File format and delivery route unconfirmed.** |
| A slide deck shown on the theatre screen. A demo or physical component can supplement it. | Kickoff | Confirmed by kickoff. Whether it runs from our laptop or an organiser machine is unconfirmed. |
| Presentation of **no more than five minutes**, possibly shorter. Final presentations December 4, 3:00–4:30 p.m. | Kickoff; guide | Maximum confirmed. **Per-team length unconfirmed**; the guide schedules "presentation guidelines and presenter order" at 11:30 a.m. on December 4. |
| Presentations share the process, demonstrate the project, and articulate the response to Create Connections. | Guide | Confirmed. |
| Five judging criteria: concept and prompt interpretation; vision and innovation; creative use of technology; craft and execution; presentation and articulation. Used as guidance, not literal scores out of ten. | Guide; kickoff | Confirmed. |
| Midweek update by **Wednesday December 2, 5 p.m. EST**: concept, progress to date, questions or challenges. | Guide; kickoff | Time confirmed. Route is Discord show-your-work per kickoff. Length and format unspecified. Organiser prompts were expected around late December 1; the repo has no record of them arriving. |
| Teams of two; experiment with Claude and other tools; include a digitally native component. No link to MoMA's collection required. | Guide | Confirmed. |
| Onsite December 3–4 at 4 West 54th Street. Check-in from 9:00, arrive by 9:30. | Guide; kickoff | Confirmed. |
| Organisers intend to show every team's work on moma.org; creators keep their IP. | Kickoff | Stated intent only. Packaging, permissions text and visitor-story consent are not settled. |

Not in the record: any requirement for a video, a public link, source code or a written statement. Don't prepare those as if required; they are backups and extras.

## Deliverables

Status key: **ready**, **needs update**, **missing**, **needs Parth** (a decision or action only Parth, or Parth and Alfonssette, can take).

| # | Deliverable | Status | Exact next step | Owner |
| --- | --- | --- | --- | --- |
| 1 | Merge the open design PRs #33, #34, #35 | needs Parth | Review and merge, or say which to drop. The deck, backup video and midweek images all wait on this. #32 is superseded by #35 and can be closed. | Parth |
| 2 | Midweek update text (`planning/20-midweek-update-draft.md`) | needs update | Rewrite for the current table: no placemats (D32), white-and-green settings built round the plate (D28), dish grid after naming (#35), QR keepsake on the phone (D30). Drop "objects build up on the tablecloth" unless #34's hiding of cloth objects in corner seating is reversed. Keep "Not tested yet" honest. | Claude, morning of Dec 2 |
| 3 | Midweek update images | needs update | The four images were captured at `28079a5`, before D28–D32, and show the old cream placemats. They also exist only inside the `midweek-update-dec2-faa009` worktree's `output/midweek/`, which a worktree cleanup would delete. Recapture from `/table-mode?replay=1` once #33–#35 are merged; save to the main checkout's `output/midweek/`. | Claude, Dec 2 by noon |
| 4 | Post the midweek update | needs Parth | Alfonssette agrees to the text (D19), then Parth posts in show-your-work. | Parth, Dec 2 by 5 p.m. |
| 5 | Final deck (`presentation/our-table-final.pptx` and `.pdf`) | needs update | Every table screenshot was captured at 12:40 on Dec 1, before D28–D32: placemats, cream and rose palette, the side-by-side toggle, the listening-layer toggle, status text. Recapture with `presentation/captures/capture.cjs` after #33–#35 merge, rebuild with `presentation/build/build.sh`. Revise wording that no longer holds: slide 3's "each seat's placemat", and the tablecloth trace on slides 1, 2 (Q4), 7 and 10. Add the QR keepsake if it belongs in the story. | deck session (Claude), Dec 3 |
| 5a | Where the Q4 detail lives | needs Parth | The app's Q4 hint ("The detail you choose goes on the tablecloth"), the deck and the midweek draft all say the chosen detail goes on the cloth. #34 hides earlier pairs' cloth objects in corner seating, which is the only table mode. Decide: show the objects again, or change the hint, deck and post to match. | Parth, before items 2 and 5 |
| 6 | Deck plan (`planning/29-presentation-plan.md`) | needs update | Its "What exists" table describes placemats (D25) and lines of earlier dishes (D26). Update with the deck rebuild. | deck session (Claude), Dec 3 |
| 7 | Timed rehearsal and slot choice | missing | Rehearse the 5-, 3- and 2-minute cuts aloud. Pick one at the 11:30 guidance on Dec 4. | Parth and Alfonssette, Dec 3 evening |
| 8 | Live demo decision (slide 8) | needs Parth | Decide after a run on the venue screen and the 11:30 guidance. If no live demo, hide slide 8. | Parth and Alfonssette, Dec 4 |
| 9 | Backup video (`output/backup-run/our-table-replay.webm`, not in Git) | needs update | Recorded 12:46 on Dec 1, before D28–D32, so it shows the old look. After #33–#35 merge, run `npm run record:backup` from `web/` on the installation Mac and watch it once. | Claude or Parth, Dec 3 |
| 10 | Offline replay (`/table-mode?replay=1`) | ready | Works on `main`. Recheck after #35, which changes the replay's earlier-dish sequence. `presentation/backup-run.md` still describes earlier dishes "in their lines". | Claude, after #35 |
| 11 | Public link: https://parthawe.github.io/our-table/ and `/replay/` | ready | Both return 200 and redeploy on every push to `main`. Check the page once after #33–#35 merge. | Claude, Dec 2 |
| 12 | Public repository and personal details | needs Parth | The repository is public. Several tracked docs carry personal email addresses and private Google Docs, Drive and Gmail links: `planning/12`, `17`, `18`, `19`, `23`, `24`, `planning/README.md`. They remain in Git history even if removed. D19 says details stay private unless both agree. Decide whether to scrub them, make the repo private again (check first whether GitHub Pages keeps serving on the account's plan), or accept it. | Parth and Alfonssette, Dec 2 |
| 13 | Stranger tests (`planning/30-stranger-test-kit.md`, `30a-observation-sheet.md`) | needs Parth | Kit is usable. Small stale points: "placemat" in the setup step, the paid-call go-ahead line (Haiku is now approved within the $1.50 ledger), the saved-plates-on-the-cloth note (D32 hides cloth objects in corner seating), and "replay being built in another session" (done). Run three pairs and send the filled sheets. | Parth and Alfonssette, Dec 2–3 |
| 14 | Fixes from stranger tests | missing | Depends on #13. | Claude, Dec 3 |
| 15 | Venue hardware | needs Parth | ViewSonic TD2465 lying flat, DJI Mic 2 in split stereo, Chrome microphone permission, `npm run table`, a phone scanning the QR on the venue Wi-Fi. None verified yet. | Parth and Alfonssette, Dec 2–3 |
| 16 | Paper cards and pen for naming (D06) | needs Parth | Not tracked anywhere in the repo. Bring them, for the demo and for any photo on slide 6. | Parth and Alfonssette, Dec 3 |
| 17 | Caveat on the presenting machine | needs Parth | Install `presentation/fonts/Caveat-Variable.ttf` on the Mac that shows the .pptx, or present from the PDF. | Parth, Dec 4 morning |
| 18 | Questions for organisers | needs Parth | Ask: deck file format; delivery route; our laptop or theirs; slot length; whether a volunteer may come up. Office hours Dec 2, 10–11 a.m. on Discord, or onsite. | Parth, Dec 2 |
| 19 | Submit | needs Parth | Final deck in the required format plus the PDF, by an internal cutoff of 12:15 p.m. Only Parth or Alfonssette submits. | Parth, Dec 4 |
| 20 | Hosted live table (Render) | needs Parth (optional) | `handoffs/hosted-live.md`. Not required by the organisers. Skip unless there's spare time. | Parth |
| 21 | Painted food: keep the drawn library, or generate with FLUX | needs Parth | BFL account is not confirmed and would need its own budget. Keeping the library needs no work. | Parth, Dec 2 |
| 22 | Decisions log (`planning/11-decisions-and-questions.md`) | needs update | D32 is only on the #34 branch. Merging #34 brings it in. | Parth (via #1) |

## Day by day

### Wednesday, December 2

- Morning: Parth merges #33–#35 (item 1). Claude recaptures midweek images and rewrites the post (items 2, 3). Decide on the public-repo question (item 12) and painted food (item 21).
- 10–11 a.m.: Discord office hours. Ask the organiser questions (item 18).
- Afternoon: set up the ViewSonic and mics, test real speech and a phone scanning the QR (item 15). Run the first stranger pair if the table works (item 13).
- By 5 p.m.: Alfonssette agrees, Parth posts the midweek update (item 4).

### Thursday, December 3 (onsite from 9:00)

- Working sessions 11:15–12:15 and 3–4: run the remaining stranger pairs; send findings. Claude fixes what they find (item 14).
- Once the table is final: recapture and rebuild the deck (items 5, 6), re-record the backup video (item 9), recheck the replay and public page (items 10, 11).
- Evening: timed rehearsal of all three cuts (item 7). Pack cards and pen (item 16).

### Friday, December 4 (morning)

- 9:00 check-in. Install Caveat on the presenting Mac or plan to use the PDF (item 17).
- 10–11:30: final read of the deck against what actually happened in testing; no new features.
- 11:30–12:15: write down slot length and order; pick the cut; decide on the live demo (item 8).
- 12:15: internal cutoff. Submit before 1 p.m. (item 19).
