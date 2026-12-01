# Code review, December 1

Reviewed `origin/main` at `b8d25b0` (everything in `web/`), plus PRs #33 (`claude/page-curation-87f6d4`), #34 (`claude/clean-table`) and #35 (`claude/dish-grid`). No application code was changed. No keys were loaded, `web/.env.local` was not read, and no paid calls were made.

**All three PRs merged while this review ran.** `main` is now `894223f` (#34, #33, #35, then #36 for docs). Every finding below still applies to `894223f`.

**Line numbers** refer to `b8d25b0` unless marked "now". On `894223f`:

- the keepsake query is still at `live-encounter.tsx:242`;
- `EarlierFeed` is at `:635`;
- the status gate (finding 7) is at `:643`;
- `ClothTraces` is at `:623`.

`globals.css` line numbers are from `894223f`; the file hasn't changed since #34.

## How this was checked

- `npm run check` with Node 22.14.0 and provider keys unset, on `b8d25b0` and again on `894223f`: lint, typecheck, **117 tests passed, 0 failed**, and the production build passed both times.
- Before they merged, PRs #33, #34 and #35 were combined on a local scratch branch (never pushed, since deleted). #33 and #34 merged cleanly. #35 conflicted with #33 in `live-encounter.tsx` (the `corner-shared` block); resolved by keeping #33's layout and swapping in `EarlierFeed`, which is also how `main` resolved it. The combined tree passed lint, typecheck and the same 117 tests, and built.
- Two findings were reproduced, not inferred:
  - **Local-only bypass:** the `main` build was started with `next start --hostname 0.0.0.0` (the same binding as `npm run table`), with no keys and scratch data files, and probed with `curl` over the Mac's Wi-Fi address.
  - **Wrong keepsake dish:** the offline replay (`/table-mode?replay=1`, 1500×950) was played to the end on `main` and on the merged PR tree, and the keepsake selector was evaluated in the page.
- Secrets: no keys or tokens in the tree or in any commit on any branch. The only `KEY=` lines in history are placeholders (`DEEPGRAM_API_KEY=<key>`). `AKIA…` matches in `design/studies/*.svg` are path data, not AWS keys. The `NEXT_PUBLIC_` variables (`STATIC_DEMO`, `BASE_PATH`, `LIVE_TABLE_URL`) carry no secrets. `.data/` (ledgers, plates, keepsakes) is git-ignored.

## Findings, most severe first

### 1. Critical: any device on the Wi-Fi can call every "local-only" route

`web/src/server/request-policy.ts:11-19` builds the request origin from the `Host` header, and `requireLocalRequest` (`:44-46`) accepts the request when that hostname is `localhost`, `127.0.0.1` or `[::1]`. A browser can't forge `Host`, but `curl` can. `npm run table` (`web/package.json:12`) binds `0.0.0.0:3100`, so the table's Wi-Fi address is reachable by every phone and laptop on the network.

Reproduced against the `main` build on `0.0.0.0` (keys unset, so nothing was billed):

| Request from the Mac's Wi-Fi address | Plain | With `Host: localhost:<port>` |
| --- | --- | --- |
| `GET /api/live/status` | 403 | 200, full budget status |
| `GET /api/live/plates` | 403 | 200, `{"plates":[]}` |
| `POST /api/live/compose` | 403 | reached Claude setup ("Add ANTHROPIC_API_KEY…") |
| `POST /api/live/plates` | 403 | reached plate validation |
| `DELETE /api/live/plates` | 403 | reached the store ("That plate isn't on the table.") |
| `POST /api/live/plates/keep` | 403 | reached the store |
| `POST /api/live/speech/token` | 403 | reached Deepgram setup |

The extra `Host` check in the `DELETE` handler (`web/src/app/api/live/plates/route.ts:54-57`) reads the same header, so it adds nothing.

**Failure at MoMA:** someone on the venue Wi-Fi with `curl` can:

- read every saved plate, including the summaries the save copy warns "can still contain personal details";
- delete plates, or write new plates and 4 MB keepsake PNGs until the disk fills;
- spend the whole $1.50 Claude allowance;
- with Deepgram configured, mint Deepgram tokens (see finding 4).

`handoffs/launch-plan.md` states the opposite (line 39 now: "The table's own API still accepts requests only from the Mac itself"), as do the operator page (`web/src/app/operator/page.tsx`, line 10 now) and the `DELETE` comment (`route.ts:48`).

Don't switch to `X-Forwarded-For`. Next fills it with `??=` (`node_modules/next/dist/server/base-server.js:604`), so a client-supplied value wins and it is just as forgeable.

**Fix (pick one before December 2):**

- **(a) Keep the app on loopback.** Run the Next app on `127.0.0.1:3100`, and start a separate ~30-line Node `http` server on `0.0.0.0:3101`. It serves only `GET /k/<32 hex>`, `/k/<32 hex>/image` (and, after #33, `/k/font` and `/textures/fabric019.jpg`) from the keepsake directory. `keepOrigin` then points at port 3101.
- **(b) One port, with a check on the real address.** Use a custom `server.mjs` that wraps `next({ dev: false })`. It answers 403 unless `req.socket.remoteAddress` is loopback, or the path matches that same allowlist. This decides on the socket address, which a client can't forge.

Either way, also:

- run the installation from a production build (`next build` then `next start`), not `next dev` (finding 6);
- correct the three statements above;
- add a regression test: a request to `http://192.168.1.20:3100/api/live/plates` with `Host: localhost:3100` must get 403. The current tests (`web/src/server/route-boundary.test.ts`, `respond.test.ts:74`) vary the URL's host but never pair a LAN URL with a loopback `Host` header.

### 2. High: the keepsake QR code gives the pair an earlier pair's dish

`web/src/components/live-encounter.tsx:242` captures the dish with `document.querySelector(".seat-b .plate-art, .live-plate")`. A selector list returns the first match in document order. In corner seating, naming loads the earlier plates (`nameDone`, `:457`), and `EarlierTray` (`:635`) renders their `.live-plate` SVGs inside `.corner-shared`, which comes before the seat B panel. So once a single earlier plate exists, the PNG saved under this pair's QR code is the newest earlier pair's dish.

Reproduced in the replay on `main`: after saving, the selector returned the tray button labelled "Earlier pair's dish: Yellow dal · Steamed rice". On the merged PR tree it returned the same dish from `EarlierFeed`. #35 makes this worse, since it renders up to 60 `.live-plate`s before seat B.

The first pair of the day gets the right dish, so a single rehearsal won't catch this.

**Fix:**

- Capture from a ref, not a document query. Put a `ref` on the seat B `PlateArt` SVG, or better, render the pair's `plate.shapes` into a dedicated off-screen `<LivePlate>` and capture that. The second option also keeps the place-setting rim ornaments out of the keepsake.
- Add a replay test that asserts the captured SVG belongs to `.seat-b`.

### 3. Medium: a Pass or End tapped while speech "Done" drains is overridden

`speechDone` (`live-encounter.tsx:205-216`) awaits `capture.finishTurn()`, which can take a second or more while Chrome or Deepgram drains, and then calls `done(key, words)`. `done` (`:156-158`) checks the `stage` and `endPending` values captured when Done was pressed, not the current ones. Pass (`:386`, `:398`) and "Type instead" stay enabled while `finishing`, and Pass doesn't bump `run.current`, so the token check at `:213` doesn't catch it.

**Failure:** the right seat presses Done on their meal memory, then Pass while it drains. The stage goes to `incomplete`, then the stale `done` moves it to `goodnews` and calls `startCompose`. A paid plate is drawn for a pair who passed. The same happens if the End confirmation is open (`endPending` reads `false` in the closure), and the stage advances under the dialog.

**Fix:**

- Keep the current stage in a ref and return if it's no longer `key` after the await.
- Disable Pass and "Type instead" while `finishing`.
- Have Pass bump `run.current`.

### 4. Medium: Deepgram use isn't bounded by the server

`issueSpeechTicket` (`web/src/server/deepgram.ts:32-66`) returns a temporary Deepgram token to the caller. The comment at `:12-13` notes an open socket outlives the 30-second token. The 240-second cap is enforced only in the browser (`web/src/lib/speech/capture.ts:191`), and `settleTurn` charges at most the reservation.

The settle route (`api/live/speech/settle`) also accepts any reservation id, so a caller can settle its own reservation at about zero and keep streaming. Through finding 1, any device on the Wi-Fi can do both. Real Deepgram spend can then exceed what the ledger records, with no ceiling except the Deepgram project balance. The table uses Chrome recognition today, so this is latent until `DEEPGRAM_API_KEY` is set.

**Fix:**

- Fix finding 1 first.
- In the Deepgram console, keep a small prepaid balance with automatic reload off. That is the pending setup step in `CLAUDE.md`, and it is the real cap.
- If Deepgram is turned on, consider relaying the WebSocket through the server so it can close the stream at `MAX_TURN_SECONDS`.

### 5. Medium: an abandoned encounter stays on screen indefinitely

`idleEligible` (`live-encounter.tsx:260-261`) covers only `notice`, `finished`, `ended`, `incomplete`, and `complete` after a save or "keep it just for us". A pair who walk away during a turn, while the plate is being made, at the reveal, during naming, at the save question, or after a save error leave their typed or spoken words and their plate on the table for the next strangers. Spoken capture runs for up to 3 minutes per turn (`BROWSER_TURN_SECONDS`, `capture.ts:44`) before it pauses itself.

**Fix:** add a longer idle limit for every stage, for example 8 minutes, using the same 30-second banner. Never save on timeout.

### 6. Medium: the installation runs `next dev`

`npm run table` is `next dev --hostname 0.0.0.0` (`web/package.json:12`). Dev mode compiles each route on its first request, so the first pair waits for `/table-mode` and every API route to compile. It also serves the dev error overlay with server stack traces, and is much slower than a production build on the table Mac.

**Fix:** add `"table:start": "next build && next start --port 3100"`, bound to loopback or wrapped by the custom server in finding 1, and use that for the installation.

### 7. Medium: since #33, nothing explains why Begin is disabled when the server can't be reached

The corner table now shows the status line only when `statusNeeded` (now `live-encounter.tsx:536`, gate at `:643`). That covers recording, interrupted or unavailable speech, and `status && !live`. If `/api/live/status` fails, `status` stays `null`, `live` is false, Begin is disabled, and nothing on screen says why.

`/api/live/status` fails when the server is down, or when Chrome was opened at the Mac's Wi-Fi address instead of `127.0.0.1` (the request is then correctly refused as non-local). On `main` the status line says "Checking the local server…".

**Fix:** treat `status === null` after the first attempt as needing the status line. Use a message that names the address: "The local server isn't answering. Open http://127.0.0.1:3100/table-mode on this computer."

### 8. Low: "We both agree" is one tap from either seat

In corner seating `ShareButtons` renders inside both plates (`live-encounter.tsx:553`). Either person's tap saves the plate for both, and the server checks only the constant `agreement: "both_seats"` (`plates/route.ts:42`). If D30's "when both agree" means both people act, record a tap from each seat before calling `savePlate`. Otherwise the current one-tap behaviour should be written down as the decision.

### 9. Low: setting the speech allowance to 0 gives $2

`speechBudgetLimit` (`web/src/server/speech-ledger.ts:23-26`) treats `0` (and anything non-positive) as unset and returns the $2 cap. The Claude ledger treats `0` as a stop (`ledger.ts:61-66`).

**Failure:** an operator sets `OUR_TABLE_DEEPGRAM_BUDGET_USD=0` to turn speech spending off, and it stays at $2.

**Fix:** match `budgetLimit()`. Add `fresh("0")` → `0` to `speech.test.ts:35`.

### 10. Low: the speech ledger is weaker than the Claude ledger

`web/src/server/speech-ledger.ts:31-35` accepts any `entries` array without checking each entry's amounts, and `:65-70` serializes only within one process (no lock file). Running `npm run dev` and `npm run table` from the same `web/` shares `.data/deepgram-ledger.json`, and their read-modify-write cycles can drop a reservation. A hand-edited string amount concatenates instead of adding.

**Fix:** reuse the Claude ledger's `validLedger` and `locked` (`ledger.ts:68-80`, `:121-135`).

### 11. Low: keyboard focus never stays in the turn field

The heading-focus effect (`live-encounter.tsx:97`) runs after React applies `autoFocus` to the textarea (`:364`, `:394`), so the h1 always wins. On the touchscreen, typing needs a tap on the field first, and an external keyboard types into nothing.

**Fix:** skip the heading focus when the stage is a typed turn for this seat, or focus the field after the heading's announcement.

### 12. Low: keepsake edge cases

- A failed keepsake shows an error with no "Try again" (`KeepCode`, `:769-772`).
- `keepOrigin` takes the first non-internal IPv4 (`web/src/server/keepsakes.ts:66`). On a Mac with a VPN or bridge interface that can be the wrong address; showing the chosen origin on `/operator` would catch it.
- Venue guest Wi-Fi often isolates clients, which would block phones from reaching the Mac at all. Launch-plan item 6 covers testing this.
- `saveKeepsake` (`keepsakes.ts:43`) does an unlocked read-modify-write of `index.json`. Two saves at once can drop an entry, and that image would then survive its plate's removal.

### 13. Low: in public demo mode the MoMA route is an open proxy for the organizer token

With `OUR_TABLE_PUBLIC_DEMO=1` and no passcode, `api/live/moma` uses `publicRead` (`route.ts:23`). That checks only `Origin` and `Sec-Fetch-Site`, which a script omits, so anyone can run searches against MoMA's API with the organizer's `MOMA_API_TOKEN`. No public demo is deployed today. If one is, require the passcode or serve the stored snapshot.

### 14. Low: "Revise the meal memories" re-sends the plate when only the story was flagged

`WaitingPanel` shows Revise for either review reason (`live-encounter.tsx:699-708`). `reviseMeals` clears both jobs and sends the meals to Claude again, even when the plate was fine and the listening layer was flagged.

### Known and unchanged: the hosted allowance resets on restart

On Render's free plan the ledger file is lost on every restart (after 15 idle minutes, and on every deploy). `handoffs/hosted-live.md:16-18` already says the Anthropic Console spend limit is the real cap. Launch-plan item 11 should stay gated on that limit.

### What held up

- **Claude ledger.** Every Claude call goes through `structuredCall` (`web/src/server/claude.ts:27-75`). It reserves the worst case before the request, SDK retries are off, and every path settles: unbilled for rejected requests, the full reservation when unclear, metered otherwise. `once()` prevents duplicate work per request id, and fresh ids each need their own reservation. No path spends without a reservation. Through finding 1, outsiders could spend the allowance, but not beyond $1.50.
- **Stale async results.** Compose, story, save, keepsake and earlier-plate loads all compare a `run` token. End encounter, Next pair, Start again and Revise all bump it. The one gap is finding 3.
- **Keepsake routes.** Codes are 128-bit random hex, checked against `^[0-9a-f]{32}$` before any file access. No path traversal, the page interpolates only the checked code, and the image route serves only PNGs that were magic-checked on save. On their own, the keepsake routes expose nothing beyond the image. The exposure is finding 1.
- **Hosted mode.** The proxy refuses to serve without a passcode, live routes re-check it, `X-Forwarded-Proto` is trusted only in hosted mode, and saving, keeping and deleting are refused.
- **Model output in the page.** SVG path data and colours are validated (`checks.ts`, `plates.ts:29-51`) and rendered as React attributes, never as markup. The QR code is path data too.

## PRs #33, #34 and #35 (all merged during this review)

The notes below were written against each PR's diff and still hold on `main`. #32 (`claude/dish-feed`) is still open; #35 supersedes it, so close #32.

**#33 (curated pages, clean corner controls)**

- Finding 7 (status line hidden when the server can't be reached).
- The new operator text repeats "the server listens on 127.0.0.1", which is false under `npm run table`.
- `/k/font` and `/textures/fabric019.jpg` are now needed by the keepsake page. Include them in the allowlist from finding 1.
- Conflicts with #35 in `live-encounter.tsx`. Resolve as above. After that, #35's z-index rules for `.corner-shared > .encounter-status`, `> .corner-candle` and `> .end-controls` (`earlier-feed.css`) match nothing, because #33 moves those into `.table-corner`.
- Otherwise sound. `/k/[code]` still interpolates only the checked code.

**#34 (clean table)**

- Hides `.cloth-traces` with CSS in corner mode, but `ClothTraces` still mounts and calls `/api/live/plates` on every load and every save. Gate it on `!corner` (now `live-encounter.tsx:623`) instead.
- Its new block sets `.plate-seat .seat-words { max-height }` twice (92%, then 96%). The first is dead on arrival.
- Removing `.seat-band` and `.seat-translation` from the markup leaves their rules in `globals.css` (see the cleanup list).
- Compatible with #35's measurements, since `.seat-place` and `.seat-plate` are kept.

**#35 (earlier dishes in a staggered grid)**

- Makes finding 2 worse.
- The feed is a `position: fixed; inset: 0; z-index: 1; touch-action: none` layer with pointer handlers, so after naming it catches touches anywhere not covered by something at z-index 2 or more. CSS masks don't change hit-testing, so the faded areas near the settings still start drags. On the merged tree, Next pair (z-index 10) still hit-tests correctly. `.speech-fallback` is unpositioned and would sit under the feed.
- Up to 60 `LivePlate` SVGs, each with its own turbulence and displacement filters, are re-transformed every animation frame while dragging. Not measured. Check frame rate on the table Mac with Chrome's FPS meter. If it stutters, paint each dish to an image once.
- `scripts/check-feed.mjs` is a useful offline check, but it isn't part of `npm run check`.
- Deletes `earlier-tray.tsx` but leaves its CSS in `globals.css`.

## Tests that are missing

1. **The local-only boundary from the network** (finding 1): a LAN-address URL with a loopback `Host` header, for every route.
2. **The live encounter.** `src/lib/encounter.test.ts` tests the reducer in `lib/encounter.ts`, which only the unused `SampleEncounter` imports. `live-encounter.tsx`, the component that runs the table, has no tests. Uncovered:
   - stale-result guards after End, Next pair and Start again;
   - the speech Done race (finding 3);
   - idle timeouts (finding 5);
   - the save, then keepsake sequence, and which SVG is captured (finding 2);
   - the Next pair hold and confirm;
   - Pass and End during the waiting stage.

   The replay backend already isolates network calls, so a Playwright run of the replay (like `check-feed.mjs`) could cover most of these without keys.
3. **The keepsake PNG itself:** `dishPng` (`live-encounter.tsx:745`), including that filters survive serialization.
4. **Speech allowance of 0** (finding 9), and concurrent speech-ledger writers (finding 10).
5. **`keepOrigin`** with several interfaces. `OUR_TABLE_KEEP_ORIGIN` is tested, but the address it picks without the override is not.
6. **The `DELETE /api/live/plates`** path that removes keepsakes along with the plate, through the route rather than `removeKeepsakesFor` directly.

## Safe cleanup

These change no behaviour. #33, #34 and #35 have landed, so nothing is waiting on a rebase.

**Unreachable code in `live-encounter.tsx`.** Both routes that render `LiveEncounter` pass `tableMode` (`app/table-mode/page.tsx:13`, `app/replay/page.tsx:9`), and `seats = corner || narrow` is then always true. So these never render:

- `edge` and the `.table-edge` block (`:300`, `:660-664`);
- the whole `!seats` branch, `.table-surface` and `.table-flow` (`:666-691`);
- the inner `corner ?` branch of the non-corner `seatPanel` (`:591-606`), `seat-dish-caption` (`:589`) and the `food`/`mat` props on `TableSettings` there;
- the `!tableMode` parts of `statusBar` ("Table mode" link, "Start over") (`:524`, `:527-528`);
- the non-corner copy in `noticeCopy`, `turnForm` and `goodNews` that only `!seats` uses. `turnForm` and `WaitingPanel`'s full mode are still used by the stacked phone layout; keep those.

**Other dead code.**

- `components/sample-encounter.tsx`: the default `SampleEncounter` is unused since #30; only `FoodIllustration` (the fictional earlier plate) is imported. Move `FoodIllustration` next to its one caller, then delete `SampleEncounter`. That also retires `lib/encounter.ts`, `lib/notes.ts`, `src/lib/encounter.test.ts` (which tests that reducer), `fixtures/public/moma-snapshot.json` and `scripts/moma-snapshot.ts`, if the GitHub Pages copy no longer needs the stored MoMA shelf. Check `build:static` after removing them.
- `components/embroidery.ts`: `threads`, `quietThread` and `nearestThread` are unused; only `seatThread` is imported (`live-plate.tsx:3`).
- `components/cloth-traces.tsx`: after #34 it shows only on phones. Either drop it from the table or keep it for the stacked layout and stop rendering it in corner mode (see #34).
- `web/README.md` is marked out of date (#36) but still documents `/table` and `/plate/demo`. Replace it with a pointer to the root README.
- `handoffs/launch-plan.md:39` (now) and `operator/page.tsx:10` (now) still say the API accepts only the Mac and the server listens on 127.0.0.1. Fix them with finding 1.

**CSS.** See the next section.

## `globals.css`: dead and overridden rules, and a consolidation plan

Line numbers are from `894223f`. `curation.css` (from #33) loads after `globals.css`. Only `/table-mode` and `/replay` render the encounter, both with `tableMode`, so the side-by-side and `edge` branches never render. Lines 1–638 were checked against `b8d25b0` and are unchanged. The audit was a selector-by-selector search for producers in `web/src`; spot-checked, not exhaustive. Recheck any rule marked dead against a screenshot before deleting it.

### Dead rules (no producer, or produced only by code that can't render)

| Lines | Selector | Why |
| --- | --- | --- |
| 54-55, 60, 77 | `.page-heading`, `.eyebrow`, `.intro`, `.closing-note` | `page-heading.tsx` deleted in #33 |
| 45-52 (and parts of 23, 82) | `.sample-notice` | `SiteNotice` removed in #33 |
| 61 (part), 67-72, 86-87 | `.muted`, `.sequence`, `.plate-layout`, `.artwork-placeholder`, `.source-story` | No producer |
| 112-117, 130, 151 | `.empty-settings`, `.empty-plate`, `.sample-turn`, `.turn-label`, `.turn-text`, `.pan-motif` | Only the unimported `SampleEncounter` |
| 276-277, 297 (part) | `.settings-thread`, `.settings-add` | No producer |
| 348-357, 460 | `.corner-shared .encounter-status/.end-controls`, `.corner-centre`, `.corner-candle`, `.corner-plate*` | Status and controls moved to `.table-corner` in #33; the candle is gone |
| 449-459 | `.earlier-tray*`, `.tray-*` | `earlier-tray.tsx` deleted in #35 |
| `earlier-feed.css:19-20` | `.corner-shared > .encounter-status/.corner-candle/.end-controls` | Those elements no longer sit in `.corner-shared` |
| 508-511, 528, 558-560, 571-572, 582 | `.seat-aside`, `.seat-notice` | No producer |
| 590, 607, 627 | `.seat-band`, `.seat-translation` | Markup removed by #34 |
| 531-536 | `.home-card*` | Home now uses `.home-choice*` (`curation.css`) |
| 621 and parts of 589/614/625/626/648 | `.has-aside`, `.detail-buttons` | No producer |
| 406-417, 422 | `.table-edge`, `.table-surface` | Unreachable `edge` / `!seats` branches |
| 111, 124, 152, 196, 220, 278-286, 334 (part) | `.pre-reveal*`, `.with-settings`, `.table-settings.compact`, `.story-layer`, `.table-scene > .result-actions .share-panel` | Only produced inside `!seats` |
| 301-302 | `.status-actions` (always empty), `.quiet-link` | `!tableMode` only |
| 328-329, 332, 372-375, 443-447, 507, 553, 564, 567 | corner-scoped `.seat-main`, `.seat-open`, `.seat-waiting`, `.seat-column`, `.seat-actions`, `.seat-dish`, `.seat-dish-caption` | Produced only by the `corner ?` branch inside the non-corner seat panel, which corner mode never reaches |
| 342 | `.seats-layout.corner .layer-controls` | The corner panel renders no layer controls |
| 498 (part), 501-502, 505-506, 513-516, 518-519, 550-551, 554-557, 563, 566 | `.plate-inside` with `.turn-field`, `.speech-turn`, `.speech-captions`, `.quiet-button`, `.job-line` | Since D31 the plate holds only a heading and one button; turn fields live in `.seat-words` |

### Override chains (only the last value applies)

- **`--edge`:** 314 → 613 → **642**.
- **Corner seat panel:** 315-318 → 436-441 → 480-484 → 588 → **643-646**. Lines 436-441 and 588 are wholly dead. Of 480-484, only `display: flex` survives.
- **Seat border-top:** 322, 326 → 442 → **647**.
- **`.seat-place` height:** 485 → 527 → 589 → 614 → 625 → 626 → **648**.
- **`.seat-words` max-height:** 649 → **652**, both added in the same #34 block.
- **`.plate-inside`:** 491-492 → 611 → **653**.
- **Plate heading:** 331 → 562 → 565 → **609**; 496 and 547 never apply.
- **Plate buttons:** 504 → 552 → **610** (primary) and **638** (secondary).
- **Words-band type:**
  - paragraphs 592 → 615 → 628
  - heading 593/594 → 616/631
  - trace words 604 → 618
  - share heading 605 → 620 → 635
- **Table mode:**
  - `.live-plate` 200 → 223
  - `.encounter-heading` margin 194 → 221
  - backgrounds: 421 and the body background at 240-245 → 467
  - 312 duplicates 526

### Later rules that lose to older, more specific ones (probably unintended)

- **573:** note padding 0 loses to 337, so notes keep 18 px of padding.
- **576/623:** the open-note `h2` at 24/22 px loses to 338, so it shows at 30 px.
- **577:** `h3` at 13 px loses to 266, so `h3.seat-name` shows at 17 px.
- **495:** the plate heading margin loses to 330.
- **451:** `.earlier-tray-empty` at 15 px loses to 334's 18 px (dead after #35 anyway).
- **517 and 638:** the plate's secondary button takes 638's white background but keeps 517's `border: 0`, underline and padding.
- **Prefix fights:**
  - 442 and 647 exist only to beat 322/326;
  - 561 says so ("Win over the older corner heading rule");
  - `curation.css:86` restates `padding: 0` to beat 192. Its "loaded after globals, so these rules win" header doesn't hold when the specificity is higher.
- **462**, the only `!important`, beats the inline opacity in `cloth-traces.tsx:51`. Since #34 it applies only to the stacked phone layout, though its comment says side-by-side.

### Consolidation plan (don't do it before the December 4 deadline unless there's slack)

1. **Screenshots first.** Capture every corner stage (the replay covers most), the stacked layout at ≤760 px, home, 404 and `/operator`. They are the before/after check for each step.
2. **Delete the unreachable code and its CSS in one PR.** That covers the dead JSX listed under Safe cleanup (the `edge` / `!seats` blocks, the inner `corner ?` branch, `status-actions`, `SampleEncounter`) and its rules in the dead table above. Also delete 449-459 and `earlier-feed.css:19-20`. That removes roughly 150 lines with no visual change.
3. **Split `globals.css`** following the `earlier-feed.css` pattern:
   - `base.css`: tokens, type, buttons and site chrome. Fold `curation.css`'s page rules into it, or into a `pages.css`.
   - `corner.css`: the plate-seat table.
   - `stacked.css`: 359-371.
   - `speech.css`: 378-401.
   - `keepsake.css`: 538-542.
4. **Collapse each override chain** into one rule holding its final value: one `--edge`, one `.plate-seat` panel rule, one `.seat-place { height: 94% }`, one `.seat-words`, one `.plate-inside`.
5. **Use one scope per layout.** Every `.plate-seat` is inside `.seats-layout.corner`, so write `.plate-seat …` throughout and drop the mixed prefixes. That ends the specificity fights.
6. **Decide the losing values with Parth,** then delete the "win over" rules (442, 647, `curation.css:86`):
   - note padding;
   - the note `h2` and `h3`;
   - the plate's secondary button.
7. **Remove the `!important` at 462.** Set the stacked opacity in `cloth-traces.tsx`, or stop rendering the traces in corner mode (see #34) and decide whether phones need them at all.
8. **Keep one cloth background.** `curation.css` 5-9 or 467; delete 421 and 240-245 after checking the screenshots.
