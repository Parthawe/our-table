# Launch plan: December 1 to the December 4 deadline (1 pm)

Written December 1, 2026, after PRs #16–#24 were merged into `main`. One page: where things are, what's left, who does it, and by when.

**Update, December 1 evening:** the to-do table below is superseded by [`submission-checklist.md`](submission-checklist.md). "What the table does now" predates D28–D32 (no placemat cards, plate-centred settings, dish grid, QR keepsakes); see `AGENTS.md` for the current table. The venue and failure sections still apply.

## Where to find things

| What | Where |
| --- | --- |
| Public link (no keys; replays authored test encounters) | https://parthawe.github.io/our-table/. The corner table replay is at `/replay/` once this plan's PR is merged. |
| The real table (Claude, speech, saving) | Installation Mac: `http://127.0.0.1:3100/table-mode`. Corner seating is the default. |
| Offline backup | `/table-mode?replay=1` (about 1:40), and the recorded video in `output/backup-run/` (see `presentation/backup-run.md`) |
| Deck | `presentation/` (rebuilt in #23; captures being refreshed for the painted food) |
| Midweek update draft | `planning/20-midweek-update-draft.md` (Parth posts it) |
| Stranger test kit | `planning/30-stranger-test-kit.md` and `planning/30a-observation-sheet.md` |
| Decisions | `planning/11-decisions-and-questions.md` (D13–D27) |
| Hosted live link setup | `handoffs/hosted-live.md` (Render, passcode) |
| The team's "10 in every category" plan | `handoffs/ten-point-plan.md` |

## What the table does now (merged and tested with mocked responses)

- A flat 24" screen at a table corner. One seat runs along the left edge facing east, the other along the bottom edge facing north. Each seat's placemat holds their own setting, question, words, notes and buttons.
- Questions:
  - Q1: what you ate today (spoken, not recorded).
  - Q2: a meal that reminds you of someone (recorded). The listener then asks one question.
  - Q3: something good that happened recently (spoken, not recorded). The plate is drawn meanwhile.
  - Q4: the detail that stayed with you (recorded).
  - Q5: naming the dish on a paper card.
- Claude Haiku 5.5 draws one dish from both meal memories using 17 authored food forms, in about 3 s and about $0.0006. It's painted in gouache and coloured pencil inside both plates.
- After Q4, each person's plate rim paints in, and their detail becomes a small object that stays on the tablecloth for later pairs. Objects stay only if both agree to save.
- After naming, earlier pairs' dishes rest in lines across the open table. Tapping one brings it to the corner; several can come at once.
- The listening layer takes about 5 s. Claude spend so far is about $0.07 of the $1.50 cap.

## Running the table at the venue

From `web/`: `PATH=/usr/local/bin:$PATH npm run table`. It makes a production build, then starts the table server on port 3100. When it prints `Our Table (production build) on http://127.0.0.1:3100/table-mode`, open that address in Chrome on the Mac, fullscreen. To restart later without rebuilding: `PATH=/usr/local/bin:$PATH npm run table:start`. Don't use `npm run dev` or `npm run table:dev` at the venue: development mode compiles each page on first use and shows error overlays.

- The table server listens on the local network, so phones on the same Wi-Fi can open the keepsake QR code. It decides by each connection's real address, not by headers: the Mac itself gets everything, and other devices get only `/k/<code>` pages, the dish image, and the font and texture that page loads. Everything else, including every `/api/live/*` route and `/operator`, answers 403. (Until the December 1 code review fix, the table ran `next dev` on `0.0.0.0` and trusted the `Host` header, so any device on the Wi-Fi could call the API by sending `Host: localhost`.)
- Open the table at `127.0.0.1`, not at the Mac's Wi-Fi address: from that address the Mac counts as another device and gets 403.
- `/operator` shows the address the QR codes use and the Mac's other network addresses. If the QR address is wrong (for example, a VPN or second network adapter), set `OUR_TABLE_KEEP_ORIGIN=http://<mac-address>:3100` in `web/.env.local` and restart.
- The live table on the public page: once Render is set up (`handoffs/hosted-live.md`), add a GitHub repository variable `OUR_TABLE_LIVE_URL` with the Render address (Settings → Secrets and variables → Actions → Variables). The next deploy shows "Sit at the live table" on the public home page. The hosted copy keeps no plates, so it shows no QR codes.

## Left to do (updated December 1, evening)

| # | Task | Owner | By |
| --- | --- | --- | --- |
| 1 | Merge #30 (lean table, QR keepsakes) and #31 (plate and text band) | Parth | Dec 1 |
| 2 | Earlier dishes as a full-size diagonal feed that slides behind the mats | dish-feed session (running) | Dec 2 |
| 3 | Curate every page: home, phone keepsake page, operator, 404, the table's open corner | page-curation session (running) | Dec 2 |
| 4 | Decide on painted food: keep the drawn library, or generate each dish with an image model (FLUX), which needs a Black Forest Labs key and a small budget | Parth | Dec 2 |
| 5 | Set up the ViewSonic flat, the DJI mics in split stereo, Chrome's microphone permission, and `npm run table` | Parth and Alfonssette | Dec 2 |
| 6 | Test real speech in Chrome and a real phone scanning the QR on the venue Wi-Fi | Parth and Alfonssette | Dec 2 |
| 7 | Post the midweek update (`planning/20-midweek-update-draft.md`) | Parth | Dec 2, 5 pm |
| 8 | Run three pairs of strangers with `planning/30-stranger-test-kit.md`; send findings | Parth and Alfonssette | Dec 2–3 |
| 9 | Fix what the tests find | Claude | Dec 3 |
| 10 | Rebuild the deck with the final screens; rehearse the pitch | deck session, then both | Dec 3 |
| 11 | Optional: live table online (Anthropic spend limit, Render, then the `OUR_TABLE_LIVE_URL` variable) | Parth | Any time |
| 12 | Optional: translation in the right half of each text band | Decide first | — |
| 13 | Send the three Pinterest image links (first plate, second plate, style pin) | Alfonssette | When convenient |
| 14 | Submit by 1 pm | Parth | Dec 4 |

## Not yet verified

- Real speech in Chrome, and the DJI Mic 2 at the venue.
- Touch on the TD2465 lying flat: the tap targets on the rotated left mat, and dragging versus tapping earlier dishes.
- How readable the left seat's rotated text is from a real chair.
- Real strangers. All runs so far used authored test memories.
- A Render deploy.

## If something fails during the demo

1. A Claude call fails or is slow: "Type instead" doesn't help here. Use "End encounter", then open `/table-mode?replay=1`.
2. Mics fail: the encounter switches to typing on its own and says why.
3. The screen or browser fails: play the backup video fullscreen (`presentation/backup-run.md`).
