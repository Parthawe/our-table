# Table mode and saved plates status

November 30, 2026. Branch `claude/table-mode-saved-plates-d308b8`.

## What was built

- `/table-mode`: the live encounter full-screen, with no site header, nav, sample notice or footer. The encounter's own status line ("Microphone off · typed mode", Claude model and allowance) stays at the top. At 1920×1080 the plate sits on the left; the note, the save choice and "Back to our plate" sit in the right column so nothing needs scrolling.
- Next pair (operator): a small dashed "Next pair" control in the top-right corner. A tap does nothing; it needs a 1.5-second hold (or Enter/Space from a keyboard), then a confirmation that says whether the pair is mid-encounter and whether their plate was saved. "Keep this pair" cancels.
- Idle return: in table mode only, after 3 minutes with no touch, key, wheel or typing, the table returns to the warm-up. The last 30 seconds show "The table returns to the start in N seconds. Touch anywhere to stay." It applies only when nothing would be lost: the "Continue" notice, Finish, an ended or incomplete encounter, or a named plate whose save question has been answered. Typing, waiting, the reveal, naming and an unanswered save question never time out. `/table-mode?idle=40` shortens the wait for rehearsal (minimum 20 seconds).
- Save choice: after "We've named our plate", both seats see "Leave our plate on the table for the next pairs?" with "Both of us agree" and "Keep it just for us". The screen lists what is kept and says it stays on this computer. MoMA and earlier plates unlock after the choice. "Keep it just for us" sends nothing.
- Store: `web/src/server/plates.ts`, route `web/src/app/api/live/plates/route.ts`, file `web/.data/plates.json` (git-ignored). The server rebuilds each record from an allowlist: food ids, labels and seats; the drawing; both origin paraphrases; the combination explanation; listening traces; motifs; time saved. It drops evidence quotes, typed turns and review fields. A trace marked as a quotation keeps only its explanation, because its words are a participant's exact words. A damaged file is never overwritten.
- Earlier plates: "Meet an earlier plate" lists saved plates newest first as "Earlier pair at this table · saved [day time]", excluding the current pair's own plate, with Newer/Older buttons and a thumbnail strip. It opens the same overview and "How this plate began" note as the fictional example. The fictional soup/bread example appears, labeled, only when no real plates exist.
- Removal: `/operator` lists saved plates with "Remove…" and a "Remove plate" confirmation. The DELETE route refuses requests under another host name or from another site, and needs `{"id", "operator": "remove-plate"}`. The dev and start scripts already bind to 127.0.0.1. To remove one without the page, with the app running:

  ```bash
  curl -X DELETE -H 'content-type: application/json' -d '{"id":"plate-…","operator":"remove-plate"}' http://127.0.0.1:3000/api/live/plates
  ```

  Or stop the app and delete that entry from `web/.data/plates.json`.

## Verified

- `npm run lint`, `npm run typecheck`, `npm test` (14 tests, 7 new for the store: save, newest-first list, shape validation, nothing private on disk, unknown shapes dropped, delete, damaged file untouched), `npm run build` with no warnings.
- Browser, 1920×1080, `/table-mode?idle=40`, with compose/story responses mocked in the page (no Claude call): full flow to naming; save choice; "Both of us agree" wrote one record with no typed words or quotes; own plate excluded from earlier plates so the fictional example showed; second pair chose "Keep it just for us" (no request sent) and saw the first pair's plate with overview and two-story note; "Back to our plate" visible without scrolling; idle return after Finish; no return after 50 seconds mid-turn; a quick tap on Next pair did nothing; hold opened the confirmation and "Clear the table" reset to the warm-up.
- `/operator` removal through the confirmation emptied the file; cross-site and foreign-host DELETEs return 403; a POST without `agreement: "both_seats"` returns 400.
- Desktop `/live` keeps the header, notice and Start over, with no Next pair or idle return.

## Not verified / limitations

- No real Claude encounter ran on this branch. Compose and story responses were mocked in the page (see PR #7 for exactly what). One real encounter is planned on `main` after merge, through the shared ledger.
- The server can't prove a posted plate came from Claude; it validates shape only. Acceptable on a local kiosk, not on a network.
- Agreement is one on-screen button labeled "Both of us agree", not two separate confirmations.
- No touch hardware, real display scaling or reach tested.
