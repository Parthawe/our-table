# Our Table inspection: remaining problems

December 1, 2026. Inspected `main` at `63de887`, after the five Codex review PRs (#44–#48), museum rims (#49), and micro-interactions (#50) merged. No open PRs were returned by the repository search at inspection time.

This is a code inspection with offline reproductions. It is not a new visual review or a physical touchscreen rehearsal. This inspection changes only this document. No provider calls, microphone capture, credentials access, deployments, or merges were performed.

## What needs attention first

1. Make the phone keepsake match the border shown at the table.
2. Make saving safe to retry after a lost response.
3. Validate stored plates before sending them to the interface.
4. Give keyboard users a way to reach older dishes in the corner feed.
5. Add timeouts and cancellation before testing Deepgram.

All five are P2 findings: concrete failures or recovery gaps to address. The Deepgram finding is conditional on enabling that provider; Chrome recognition is the current default. This inspection did not establish a new P1 failure.

## 1. The phone keepsake loses the museum border

**Evidence: code-confirmed mismatch with decision D35.**

- `web/src/components/live-encounter.tsx:779–780` renders the hidden keepsake source with `<LivePlate shapes={plate.shapes} label="" />`.
- `web/src/components/live-plate.tsx:12` renders plain ceramic circles and the food. It accepts no rim selection and renders no museum image.
- The visible corner plates use `PlateArt` with per-seat rim choices. D35 says the keepsake image keeps the border.
- The new image-embedding work in `dishPng` cannot restore a border that is absent from its source SVG.

**What a participant gets:** a bordered dish on the table, then a plain plate on their phone. The food is still the correct pair's food; this is a border mismatch, not the earlier wrong-dish bug.

**Fix:** decide which of the two different seat borders belongs on the single shared keepsake, or whether each seat gets its own image. Pass that selection into the dedicated export renderer. Keep exporting from the pair's own shapes rather than querying an SVG elsewhere on the page.

**Acceptance test:** give the encounter a non-default border, save, decode the exported image, and verify that the selected border is present. Test a failed rim-image load and retry. Checking that a QR exists is insufficient.

## 2. A save retry creates a second plate

**Evidence: reproduced offline with fictional data.**

Calling `savePlate` twice with the same replay snapshot created two records with different IDs. `web/src/server/plates.ts:112–118` generates a fresh plate and appends it on every call. The save request has no durable contribution/request identity.

**Failure:** the server writes the plate, but its response is lost. The interface reports an error. The pair taps Try again, and the server saves the same contribution again. The duplicate appears in the archive and counts toward the 500-plate limit.

**Fix:** generate a contribution ID once per encounter and reuse it for every save retry. Persist that identity with the record and return the existing result for an exact retry. Reject the same identity with different content. Do not deduplicate solely by matching story text: different pairs may legitimately share similar stories.

**Acceptance test:** save successfully, discard the response, retry with the same identity, and assert one stored plate and the same returned ID. A different encounter must still save independently.

## 3. Stored plate records are not validated when loaded

**Evidence: reproduced offline with a temporary file.**

`web/src/server/plates.ts:90–101` checks only the outer version and whether `plates` is an array. A file containing `{"version":1,"plates":[null]}` was accepted; `listPlates()` returned the null entry.

**Failure:** damaged or manually edited local storage can reach the client as a supposedly valid `SavedPlate`. `ClothTraces`, the earlier feed, and the operator interface assume real objects with components, motifs, shapes, and timestamps. An invalid record can break rendering instead of producing a controlled storage error. Other invalid entries can fail during sorting.

**Fix:** validate every saved record on load, including IDs, dates, required arrays, allowed motifs, and shape fields. Return a clear operator error and preserve the original file if it fails. Use a schema for the saved format; the pre-save input schema has different fields and semantics.

**Acceptance test:** cover null entries, malformed timestamps, missing motifs/components, and unsupported shapes. Verify a controlled failure before client delivery and no overwrite of the damaged file.

## 4. Keyboard users cannot browse every dish in the corner feed

**Evidence: code-level finding; not rerun in a browser in this inspection.**

- `web/src/components/earlier-feed.tsx:108` sets sufficiently off-screen dishes to `visibility: hidden`, which removes them from ordinary keyboard focus navigation.
- The region at lines 239–243 has pointer and wheel handlers, but no keyboard scrolling control or focusable region with arrow handling.
- The focus handler at line 250 can reveal a dish only after it receives focus. It cannot make an already hidden button reachable.
- Corner mode also hides the separate Meet an earlier plate control (`live-encounter.tsx:563`).

**Failure:** once the archive exceeds the visible area, Tab can reach visible dishes but provides no dependable way to bring the remaining hidden ones into view without a pointer or wheel.

**Fix:** add keyboard-operable older/newer controls or a roving-focus list that moves the feed and reveals the target before focusing it. Preserve the existing touch interaction and reduced-motion behavior.

**Acceptance test:** populate the maximum displayed feed, use only the keyboard, and reach every displayed dish, open its label, close it, and return to the encounter controls. Run this at the venue resolution and with reduced motion enabled.

## 5. Deepgram startup can wait without a timeout

**Evidence: code-level finding; no Deepgram connection was made.**

- The grant fetch in `web/src/server/deepgram.ts:44–49` has no abort signal or application timeout.
- The WebSocket opening promise in `web/src/lib/speech/turn-stream.ts:79–99` waits for open, error, or close without a startup deadline.

**Failure:** a stalled grant or connection can leave the turn in Starting with Done disabled until the network stack fails or the person chooses another path. A generation guard rejects late results, but does not itself cancel the underlying grant request.

**Fix:** give the grant and socket handshake explicit deadlines, cancel pending startup on reset, and enter the existing typed fallback with a useful explanation. Account conservatively for any reservation whose dispatch status is uncertain.

**Acceptance test:** mock a grant that never resolves and a socket that emits no events. Assert bounded recovery, stopped input, no late turn mutation, and correct reservation handling. The browser recognizer already has its own startup timeout; do not report that older issue as still open.

## Decisions and operating limits

- **Earlier origin stories:** the current corner feed opens food labels, not the two source stories. D34 explicitly adopts the label-on-dish interaction, so this report does not classify it as a regression against the current decision. It does reduce the earlier concept's connection between pairs. Decide explicitly if the two-story note should return.
- **Deepgram spending:** the server reserves an estimated four-minute turn, but the stream duration is enforced by the client. A client-held temporary token is not a server-enforced dollar cap. Keep Deepgram disabled until its provider controls and first test are authorized. If strict server enforcement is required, use a bounded relay or another enforceable provider mechanism. This was already identified in the earlier code review.
- **Phone links:** the keepsake is hosted on the table computer. The phone must reach that computer on the same network; the link depends on the computer and server remaining available. A downloaded image survives independently. Venue Wi-Fi client isolation and network-interface selection are still hardware/network checks, not verified capabilities.
- **Retention and recovery:** local files and the operator removal page exist. They do not establish an agreed retention period, backup procedure, or visitor withdrawal process for the installation.

## The previous five findings

| Finding | Current status |
| --- | --- |
| Previous-pair speech arriving after reset | Fixed in #44. Both speech engines have regression coverage. |
| Invalid speech ledger entries inflating allowance | Production validation landed in #39; #45 added dispatch-level regression coverage. |
| Zero speech budget reverting to $2 | Production parser fixed in #39; #46 added dispatch-level regression coverage. |
| Public-demo keepsake writes | Fixed and tested in #47. |
| Missing narrow-screen QR, loading and retry states | Fixed in #48. Its browser test passed at 390, 760 and 1920 pixels on that PR's tested revision. |

Those PRs are now merged in the inspected checkout. They should not be listed as unresolved findings. The browser evidence above predates #49–#50; it does not establish that those later visual changes were rehearsed.

## Verification in this inspection

- Current `npm test`: **137 passed, 0 failed**, with provider keys explicitly cleared in the command environment.
- Contract checker: **7 fixtures, 47 invariant/acceptance cases passed**; no providers called.
- Duplicate save: reproduced with the authored replay composition and listening layer in a temporary store.
- Invalid saved record: reproduced with a temporary store containing one null entry.
- Temporary stores were removed after the reproductions. Actual visitor files and `.env.local` were not read.
- No current production build, new browser walkthrough, rim image comparison, microphone test, or physical QR scan was performed in this inspection.

## Recommended next pass

Fix the keepsake border and retry identity first. Then add stored-record validation and a keyboard route through the feed. Rebuild and run the offline encounter test against the combined current code, including the newest button placement and rims. Finally, rehearse on the actual touchscreen with two people, physical naming cards, and a phone on the venue network. Deepgram testing remains a separate, explicitly authorized step.
