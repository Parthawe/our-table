# Combined offline verification of PRs #51–#55

December 1, 2026. All five proposed fixes were applied together in a detached, isolated test checkout based on `63de887`. No PR, branch or commit was merged. The shared application's source files were not changed.

Test checkout: `/Users/parth/Documents/ChatGPT/our-table-fixes/combined-verification`

This checkout intentionally contains the five patches as uncommitted changes. It is a test copy, not a delivery branch or a deployed build. No environment files or visitor data were copied into it.

## Revisions tested

| PR | Commit | Change |
| --- | --- | --- |
| [#51](https://github.com/Parthawe/our-table/pull/51) | `7c6108a` | Museum border in the phone keepsake; export crop removed. |
| [#52](https://github.com/Parthawe/our-table/pull/52) | `ef11512` | Durable contribution identity, locked save retries, conflict handling and removal tombstones. |
| [#53](https://github.com/Parthawe/our-table/pull/53) | `a9fa11a` | Persisted plate validation before delivery or mutation. |
| [#54](https://github.com/Parthawe/our-table/pull/54) | `1c0658a` | Keyboard access to hidden earlier dishes. |
| [#55](https://github.com/Parthawe/our-table/pull/55) | `94595f0` | Speech grant and socket startup deadlines and cancellation. |

All five patches applied without conflicts. This matters particularly for #52 and #53, which both change the plate store, and #51 and #52, which both change encounter orchestration.

## Results

| Check | Result |
| --- | --- |
| Lint, type checking, Node tests and production build (`npm run check`) | Passed; **144 tests, 0 failures**. |
| Contract checker | Passed; **7 fixtures, 47 invariant/acceptance cases**. |
| Patch whitespace (`git diff --check`) | Passed. |
| Existing keepsake browser regression | Passed at **390, 760 and 1920 px**. |
| Exported museum-border regression | Passed at **390, 760 and 1920 px**; verifies the rim selection and colored pixels in the exported PNG. |
| Keyboard feed regression | Passed at **1920 px** for all **60 fictional dishes**, with normal and reduced motion, plus open/close, Home/End and leaving the feed. Its typed encounter and keepsake checks also passed at 390 and 760 px. |

Each browser run used fictional typed memories, completed the encounter through physical-naming confirmation and both-seat save agreement, held the keepsake response to expose loading, simulated a failure, retried, and verified the QR. The retry did not regenerate the food.

Every API response in the browser runs was mocked. External browser requests were blocked. The production-build command explicitly cleared provider keys; no provider calls or microphone capture were performed. Test servers and browser processes exited after their checks.

## Reproduce

From the isolated checkout's `web/` directory, using Node 22.14 or later:

```sh
ANTHROPIC_API_KEY= DEEPGRAM_API_KEY= MOMA_API_TOKEN= PATH=/usr/local/bin:$PATH npm run check
PATH=/usr/local/bin:$PATH node --experimental-strip-types scripts/check-keepsake.mjs
PATH=/usr/local/bin:$PATH node --experimental-strip-types scripts/check-keepsake-rim.mjs
PATH=/usr/local/bin:$PATH node --experimental-strip-types scripts/check-feed-keyboard.mjs
```

From its project root:

```sh
python3 contracts/checks/validate.py
git diff --check
```

The browser scripts require a checkout without environment files. They use installed macOS Chrome by default; `CHROME_PATH` can select another installed Chrome executable. They do not install a browser or connect a provider.

## What these passes do not establish

- Actual speech-recognition accuracy, accents, device selection or venue noise handling.
- Touch reach, glare, display scaling, or whether both people understand the prompts without staff.
- A phone reaching the table computer on venue Wi-Fi or scanning the physical QR.
- Live model latency, output quality, refusals or billing behavior.
- Retention and withdrawal decisions, or permission to publish visitor stories.
- That Parth has approved merging or deploying these fixes.

Next: review Claude's enhancement prioritization, keep speculative features separate from these tested repairs, and rehearse the selected combined version on the physical installation after Parth decides what to merge.
