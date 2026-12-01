# Claude implementation review

Reviewed November 30, 2026, against `8d32679`. Changes are local and uncommitted. No credentials were read, no provider requests were made, and nothing was deployed or pushed.

Parth asked to wait while Claude finished editing. Review edits paused for more than 30 minutes, then resumed after checking the checkout. No new commits appeared during that pause.

## Scope preserved

The review keeps Claude's current typed encounter, Haiku 5.5 selection, SVG food drawing, separate listening layer, physical naming, local saved plates, and optional sample-only public mode. It does not restore the older FLUX or speech plans or redesign the table.

## Findings and fixes

| Priority | Failure in the reviewed version | Local fix and evidence |
| --- | --- | --- |
| P1 | A public-demo server could return saved visitor plates through GET `/api/live/plates`, even though the public interface hid live mode. | `web/src/app/api/live/plates/route.ts:26` blocks public-mode reads before opening the store. All saved-plate operations require a local request. Route tests use an intentionally unreadable private store to verify the guard runs first. |
| P1 | Paid routes accepted cross-site JSON text submissions against a local server. UI restrictions alone did not protect the pilot allocation. | `web/src/server/request-policy.ts` checks browser request origin and loopback host; `web/src/server/respond.ts:6` requires JSON content type and a plain object body. Only free MoMA matching is permitted on a hosted public demo. These checks are a local installation boundary, not operator authentication. |
| P1 | Malformed ledger entries could produce invalid totals and bypass the spending comparison. A configured zero allowance became the default allowance. Reservations omitted schema content and underestimated non-English text; automatic SDK retries could issue another generation under one reservation. | `web/src/server/ledger.ts:68` validates every financial entry and finite totals, preserves zero as a stop, rejects invalid reservations, and locks file updates. `web/src/server/claude.ts:21` disables SDK retries; line 37 includes the serialized schema and UTF-8 content in the reservation estimate. Tests cover corruption, zero budget, locking, and a mocked 503 with exactly one attempted request. |
| P2 | Cache pressure could evict pending requests and dispatch duplicate work. Reusing an ID across routes could return the wrong response; reusing it with different input silently reused old output. | `web/src/server/respond.ts:24` scopes IDs by operation and input fingerprint, evicts completed entries only, and refuses new work when all slots are pending. Regression tests exercise cache pressure and conflicting inputs. This remains process-local deduplication. |
| P2 | A drawn motif could cite the wrong participant or a phrase assembled across separate turns. A composition could name both participants' foods while drawing only one participant's components. | `web/src/server/checks.ts` requires motif evidence within an individual turn from the attributed speaker and requires a visible shape for each seat. Invalid results go to review rather than being silently accepted. Tests cover both failures. |
| P2 | The public-mode flag depended partly on redirects generated at build time. A previously built server started with the public flag could still show private pages. | `web/src/proxy.ts` applies the page redirect at runtime. Status in public mode no longer reads or exposes the private spending ledger. Production HTTP checks verified redirects for `/live`, `/table-mode`, and `/operator`. |
| P2 | Save copy promised that nothing naming a participant was retained, although generated summaries could contain names or other personal details. | `web/src/components/live-encounter.tsx:422` tells participants to review both stories, explains that summaries can contain personal details, and distinguishes local saving from online publication. The existing shared save decision is retained. |
| P2 | While confirming an end, participants could still submit the underlying turn. Closing a story note lost the originating keyboard focus. | `web/src/components/live-encounter.tsx` disables the turn controls during end confirmation and restores focus to the note opener on close. These changes passed static checks; a complete mocked live browser encounter was not completed in this review. |
| P2 | An API-hosted thumbnail URL containing query credentials could be forwarded to the browser. | `web/src/server/moma.ts:22` parses thumbnail URLs, permits only the expected HTTPS host without user credentials or a custom port, and removes query strings and fragments. Fetch-mocked tests verify stripping and rejection. No organizer token was used. |
| P2 | Basic authentication accepted malformed credentials without the required separator and mishandled non-ASCII passcodes. | `web/src/server/passcode.ts` requires the separator and decodes UTF-8. Regression cases cover malformed input and Unicode. |

## Verification

- `npm run check`: lint, type checking, 70 tests, and production build passed with provider keys explicitly cleared from the command environment.
- `python3 contracts/checks/validate.py`: 7 fixtures and 47 invariant/acceptance cases passed; no providers called.
- `git diff --check`: passed.
- Local production HTTP checks: public saved-plate reads returned 403; public status exposed no private ledger; private pages redirected to `/table` in public mode.
- Browser inspection: completed the stored sample through its reveal and inspected the plate and note layout. Checked the live table's unrecorded warm-up and disclosure with providers unavailable. The live Begin control stayed disabled. Temporary browser request interception was cleared; no synthetic response was injected successfully.

## Limits and next work

1. Deduplication is not durable across restarts, cache eviction, or multiple server instances. Before supporting interrupted-session recovery, add persistent job identity and a way to retrieve completed results without starting a fresh generation. Do not promise exactly-once billing.
2. The file store and spending ledger support this local pilot. They do not establish a shared hosted database or a distributed spending limit. An orphaned ledger lock blocks further work and needs operator inspection; never delete a lock to bypass an unexplained reservation.
3. Structural checks do not prove that a drawing looks good, every SVG path is meaningful, or every summary faithfully interprets a person. Full live keyboard behavior, drawing quality, provider latency, and refusal recovery still need a deliberate pilot test. No new paid test was run.
4. Prices and model availability in the inherited implementation were not independently reverified here. The local estimate is not a substitute for the provider workspace limit or billing record. Keep the existing $1.50 provider allocation and confirm current pricing before authorizing another paid run.
5. Public mode permits free collection-title matching when configured. It does not authorize exposing local stories, enabling paid routes, or deploying this checkout. Passcode protection does not replace those boundaries.
6. Some earlier planning and status files describe speech, Sonnet, or FLUX. Treat them as historical. `handoffs/codex-review.md` describes the implementation reviewed here; this report records the additional fixes and limits.

The next useful step is a complete offline fixture-driven live encounter, including note focus, end confirmation, save/private choice, and earlier-plate browsing. After that, a separately authorized paid encounter can assess whether the generated food and listening notes meet the artistic intent.

## Integration onto current main (December 1, Claude)

Codex reviewed `8d32679`. By then `main` had gained live speech (PR #10), the corner and phone layouts (#8) and the GitHub Pages export (#11). Claude carried these fixes onto `65f7119` without changing their behaviour:

- `api/live/status`: kept the new `speech` field and Codex's public-mode and local-request guards. In public mode, speech reports unconfigured with a zero budget.
- `live-encounter.tsx`: re-applied the end-confirmation guard, note-focus restore, `data-note-trigger` markers and the revised save copy to the restructured component. In the corner and phone layouts the turn fields sit in seat panels outside `.pre-reveal`, so they aren't made inert. The `done()` guard still blocks submitting a turn, typed or spoken, while the end confirmation is open.
- Speech routes (`api/live/speech/token`, `settle`) already go through `handle()`, so they inherit the local-only, same-origin and JSON checks. A new test in `route-boundary.test.ts` confirms that hosted and cross-site requests get 403 and that Deepgram is never contacted.

Verification on the integrated branch: `npm run check` (lint, types, 100 tests, build), `npm run build:static`, contract checks, and local production HTTP probes. A local status request returns 200. A hosted Host header, a foreign Origin, or `Sec-Fetch-Site: cross-site` returns 403. A `text/plain` body returns 415. No provider keys were loaded and no paid calls were made.
