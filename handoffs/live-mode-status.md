# Live typed mode and MoMA matching status

November 30, 2026. Commit `e11a2d5` on local `main` (not yet pushed when written).

## Scope change

Parth chose to skip Deepgram for now and use Claude and MoMA's Collection API. Speech capture and BFL image generation remain unconnected. The microphone/camera response policy is unchanged. Anthropic API credit hasn't been added, so no Claude call has run.

## What was built

- `/live`: the adopted encounter with typed turns. Warm-up stays untyped. After both meal memories, Claude Sonnet 5.5 returns one evidence-checked composition and an SVG plate drawing. The drawing is rendered as React paths with whitelisted commands and colours, never injected as markup. After both listening responses, a separate call writes the listening layer. The food drawing never changes when listening arrives.
- Server checks: every food must quote the speaker's exact typed words; each seat needs at least one grounded food or the plate is held for review; a "quotation" that doesn't match the listener's words is relabelled as paraphrase; drawn motifs need a quoted source.
- Spending: `web/src/server/ledger.ts` reserves each call's worst case before sending and blocks at $1.50 cumulative (Parth's Claude allocation). It doesn't reset monthly and fails closed if unreadable. File: `web/.data/claude-ledger.json`, git-ignored, costs only. Model fallback on refusal (`fallbacks: "default"`) is on.
- MoMA: after physical naming, `/table` and `/live` open "Find this plate at MoMA". It searches collection titles for the plate's foods and shows up to six works with API thumbnails, one note at a time, linking to moma.org. Without a Claude key, matches are plain title matches labelled as such. With a key, Claude picks up to three and explains from catalogue metadata only, falling back to title matches if that call fails.
- Keys: `ANTHROPIC_API_KEY` and `MOMA_API_TOKEN` are read server-side from `web/.env.local` (git-ignored; template in `web/.env.example`). The top-of-page notice is accurate per route.

## Verified

- Lint, TypeScript, the 7 existing tests, and the production build pass.
- MoMA API probe: only `searchtype=title` works (`keyword`, `artist`, `medium`, `all` return 500). `thumbnail` loads from `api.moma.org` without the token; the `fullImage` host doesn't resolve.
- Browser: `/table` through naming to the MoMA view showed real works with thumbnails (e.g. Jean Painlevé, *Fish in Profile*; Andy Warhol, *Heinz Tomato Ketchup Box [Prototype]*). The note and Back to our plate work, with no console errors.
- `/live` without a Claude key stops at Begin with setup instructions; the API routes return 503 explaining the missing key.

## Not verified

- Any Claude call: drawing quality, the listening layer, real token cost, latency.
- The Claude-chosen MoMA picks.
- Which MoMA works appear varies between searches when several rank equally.

## Next dependency

Add Anthropic credit, then run one typed encounter and record cost and timing from the ledger. Parallel planning sessions are covering translation (`planning/28`), venue audio (`planning/27`), the midweek draft (PR #1), the presentation (`planning/29`), and offline server tests.
