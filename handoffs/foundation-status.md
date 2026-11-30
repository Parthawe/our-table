# App foundation status

November 30, 2026. The authorized local fixture integration is complete and ready for review. Write scope remains `web/**` and this file. The initial scaffold was checkpointed by the setup chat in `cbafea8`; this continuation has no Git mutations.

## Working preview

[Open the sample encounter](http://127.0.0.1:3100/table).

The verified dev server is intentionally left running on loopback:

- Command from `web/`: `PATH=/usr/local/bin:$PATH npm run dev -- --port 3100`
- Executor session: `9172`
- Listening Node/Next process: PID `59921`, `127.0.0.1:3100`
- Runtime used for checks: Node `22.14.0`, npm `10.9.2`
- Restart using Node 22 and the same npm command if the process ends. Stop the owned server with Ctrl-C in its retained session, or signal that specific PID after confirming it is still the matching process.

The separate executor shell currently defaults to Node 18. `web/.nvmrc` selects Node 22; `web/.npmrc` enforces the minimum. No credentials or environment file are needed. No external Site was registered or deployed.

## Implemented behavior

`/table` replays warm-up → sample notice → meal A/B → listening A/B → reveal → physical naming → completion → optional fictional soup/bread discovery → return. Every turn uses Show sample turn and explicit Done. A is the left seat and B the right; listening A responds to B's meal, listening B to A's.

The two public v1 rendering fixtures are copied unchanged into `web/src/fixtures/public/` and checked for exact parity in tests. The adapter rejects unsupported schema versions and non-sample audiences. Private fixtures/evidence are not imported into the runtime. The initial unrelated rice/lentil fixture was removed; `/plate/demo` now previews the same public fish/Maggi example.

One immutable authored food asset is selected after both meal examples. Listening A and B advance the independent story revision and select the matching source-attributed traces. The final food is revealed only after both listening turns. Hide/show listening layer changes the independent text/motif group while keeping the food file and layout fixed. Both authored SVG illustrations are clearly labeled samples; placeholder IDs are resolved explicitly in the app without rewriting contracts or claiming generated output. Genuine licensed Caveat is preserved.

Food-detail buttons open one reserved note with the meal source, listener attribution, and labeled paraphrases/interpretation. New details replace the note. Escape/Close returns focus to the opener. Selection revisions and a run identity reject stale note results, including after Close, archive transitions, return, and reset. Notes resolve synchronously here; no fake network wait or history retrieval is added.

Physical naming asks What would you name it? and confirms We've named our plate, with no typed title or digitization. Earlier-plate controls are absent until confirmation. The fictional plate has distinct overview, both-origin, Close, and return behavior. Own contribution identity, exact food asset, story revision, and naming completion survive browsing and Finish. Archive entry/return now move keyboard focus to the corresponding heading.

Capture is always `stopped`; microphone/camera response policy stays disabled. No audio APIs, provider requests, credentials, generation delay, public publication, QR, or storage are added. State lives only in React memory in the mounted route. Reload, Reset sample, or remounting starts over, as the UI explains. No ID is presented as evidence of durable saving.

Pass preserves missing evidence and prevents a finished reveal. End sample pauses progression pending Keep going / End encounter; ended runs claim no saved result. Reset remains available. No fabricated missing source is substituted.

## Validation

| Check | Result |
| --- | --- |
| `npm run check` | Passed after the final focus fix: lint, route type generation / TypeScript, seven tests, production build. No new dependencies. |
| Seven Node tests | Passed: stage/naming/archive/Done gates; immutable food and independent story revisions; every missing-turn case; note replacement/stale selection; overview/origins/Close/return; end/Finish/reset; exact public-fixture parity and schema/audience rejection. |
| Browser click-through | Completed all four turns, source-attributed reveal, layer toggle, fish/noodle note switching, physical naming, fictional overview/two-source note, Close, return, and Finish. No app console errors observed. |
| Keyboard | Enter/Space activated sample turns and naming. Notes received heading focus; Escape restored the food selector. Archive entry and return received correct heading focus after the fix. |
| Narrow viewport | Replayed the path at 390 × 844. Food/note reflow into a single column; note text and controls remain readable. DOM content width equaled viewport width, with no horizontal overflow. Temporary viewport override was reset. |
| Position checks | Same food source and document bounds across listening-layer toggles and personal-note changes; same archive food bounds across overview/origins note changes. |
| Recovery | Browser-tested Pass blocking, end cancellation/confirmation, Reset, and reload returning to warm-up. No persistent browser storage is used. |
| HTTP smoke | `/`, `/table`, `/plate/demo`, `/operator`, and both SVG assets returned 200. Every page retained `Permissions-Policy: microphone=(), camera=()`. |
| Client boundary check | Inspected runtime import graph and scanned all 13 production JS chunks for private encounter/evidence/transcript field markers; none found. This supplements the explicit public-only import boundary. |
| Scoped whitespace | `git diff --check` passed. Root/planning changes visible in the shared checkout belong to setup work and were not edited here. |

Node 22.14 prints an experimental type-stripping notice for the built-in TypeScript test command. Existing ESLint 10 peer-range warnings from three bundled plugins remain documented; lint passes. The one mechanical design scan flagged the existing Arial body fallback as an overused face; it was retained to preserve the adopted readable supporting stack and keep this slice scoped. Browser inspection confirmed actual Caveat on prompts and short traces. No new design system, media-generation run, or extra feature work was introduced.

## Limits and next dependency

This is a stored-sample click-through, not a live encounter or production installation. It has no durable save/keepsake, authenticated operator actions, public approval flow, live missing-input recovery, or asynchronous provider failure/retry handling. The authored drawings are illustrative assets, not final art direction or verified recipes/hit regions. Touch reach, glare, two seated viewing angles, and venue hardware remain untested. No public policy text is invented.

The local path now adopts `contracts/v1` public renderings and `design/interface-spec.md` behavior; those owners' files remain untouched. Real capture/provider/storage/publication work still requires the unresolved authorization, budget, equipment, consent/retention, and recovery decisions described in their handoffs. The setup chat can review these scoped changes and handle Git. No branch changes, stage/commit/push/reset/stash/worktree action, deployment, purchase, provider activation, or cross-chat message was performed.
