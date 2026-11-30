# Review brief for Codex

December 1, 2026 (prepared the evening of November 30). Repository: https://github.com/Parthawe/our-table, branch `main`.

Please review what Claude built during the November 30 session. Report findings by severity with `file:line`, a concrete failure scenario for each, and a suggested fix. Don't change behaviour that the decisions below fix in place; flag it instead.

## What to review

**Code range:** `git diff 6133498..main -- web contracts`. That covers 39 files and about 2,750 added lines, mostly `web/src/server/`, `web/src/components/` and `web/src/app/api/live/`. Commit `6133498` is the last commit before this session's code. The earlier sample app (`/table`) was reviewed in an earlier phase; review it only where this range touches it.

**Docs merged in the same range** (prose, lower priority): `planning/20`, `27`, `28` and `29`, `design/studies/2026-11-30/`, and `handoffs/live-mode-status.md`.

## The product, in one paragraph

Our Table is a website shown full-screen on a display that serves as a table. Two people sit side by side. After an unrecorded warm-up, each types a meal memory (speech is deferred), then each types what stayed with them from the other's story. Claude draws one shared plate from the two meal memories. The plate is SVG path data, validated and rendered as React elements. A second Claude call writes a separate listening layer: short traces, who noticed what, and small authored motifs. That layer never changes the food. The pair names the plate on a physical card. Afterwards they can open MoMA collection works whose titles name their foods, and earlier plates that other pairs chose to leave on the table. Read `AGENTS.md`, `planning/04-experience.md` and `planning/11-decisions-and-questions.md` (D13–D16) for the adopted rules.

## Decisions to respect (not bugs)

- Claude Haiku 5.5 is the only model (`claude-haiku-5-5`), chosen for cost. No server-side refusal fallback, because Haiku doesn't offer one.
- Typed turns stand in for speech. The microphone/camera `Permissions-Policy` stays blocked.
- One food image per pair, from the meal memories only. Listening never regenerates the plate.
- Naming happens on paper. No digital title is stored.
- Saved plates and the spending ledger are local files in `web/.data/` (git-ignored). There is no hosted database.
- Public demo mode (`OUR_TABLE_PUBLIC_DEMO=1`) is meant to expose only `/table` and MoMA matching.

## Where to look hardest

1. **Spending control** (`web/src/server/ledger.ts`, `claude.ts`). Can any path send a Claude request without a reservation, double-charge, under-reserve, or let the cumulative $1.50 cap reset? Check concurrent requests, process restarts, a corrupt ledger file, unknown models, and errors after dispatch. Requests are deduplicated by request id (`respond.ts` `once`); check retries and reloads.
2. **Grounding and attribution** (`checks.ts`, `live.ts`). Every food must quote the speaker's exact words, each seat must keep a food, and a "quotation" must match the listener's exact words or be relabelled as paraphrase. Look for ways model output can claim words nobody typed, swap seats, or attach a trace to the wrong person's food.
3. **Model output to UI safety** (`checks.ts` path and colour whitelist, `live-plate.tsx`). Can any model-controlled string reach the DOM as markup, URL, style or event handler? SVG path data is regex-checked and rendered as `<path d>`.
4. **Privacy of saved plates** (`plates.ts`, `api/live/plates/route.ts`). Saving needs both seats' on-screen agreement and must never store typed words or evidence quotes. Check that the save payload can't be widened by a crafted request, and that removal is limited to the local operator.
5. **Public demo mode** (`public-mode.ts`, `next.config.ts` redirects, route guards). On a hosted copy, can a visitor reach Claude, write files, or reach operator actions by any route or HTTP method? Redirects are computed at build time, so the flag must be set before `next build`.
6. **MoMA integration** (`moma.ts`). Only `searchtype=title` works (probed). The token is a query parameter: check it can't leak into logs, errors or client responses. Thumbnails must come only from `api.moma.org`.
7. **Client state** (`live-encounter.tsx`). Stale responses after reset or "Next pair" must never land on the new pair. Check focus handling, Escape, the idle timeout, and that a plate is never discarded mid-encounter.

## How to run

```sh
cd web
nvm use            # Node 22.14+; on Parth's machine: PATH=/usr/local/bin:$PATH
npm ci
npm run check      # lint, typecheck, 59 tests, production build
cd .. && python3 contracts/checks/validate.py
```

The checks need no keys and make no network calls. To run the app: `npm run dev -- --port 3100`. Live mode needs `ANTHROPIC_API_KEY` and `MOMA_API_TOKEN` in `web/.env.local` (template: `web/.env.example`). Please don't make paid Claude calls during review. If one is unavoidable, it costs about a cent and goes through the ledger.

## Evidence so far

- `npm run check` passes on `main` (`1bb58f5`): 59 tests, lint, types and build. Contract checks: 7 fixtures, 47 cases.
- Offline tests found and fixed eight bugs, listed in PR #5: in-word evidence matches, duplicate ids, MoMA pick fairness, traces on the wrong food, empty MoMA ids, a `once` eviction race, pricing of unknown models, and a seat being dropped when capping components.
- Real runs on Haiku 5.5: four typed encounters plus MoMA picks, about $0.03 in total. A plate takes about 45 seconds.
- Public mode was checked on a local production build: `/live`, `/table-mode` and `/operator` return 307 to `/table`, Claude reports off with a key present, plate saving returns 403, and MoMA search works.
- Not verified: behaviour on the venue display, real speech, multiple tables at once, a hosted deployment, and participants other than the two creators.

## Known weak spots (already suspected)

- Haiku's plate drawings are simple. That's an art-quality limit, not a safety issue. A restyle toward embroidered linen is in progress on a separate branch.
- MoMA results vary between searches when several works rank equally.
- The in-memory `once` map and the ledger lock are per process; a multi-instance host would need shared storage. Public mode avoids Claude for this reason.
- Error copy in locked public routes still mentions `.env.local`. These routes aren't reachable from the public UI.
