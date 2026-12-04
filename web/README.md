# Said Over Dinner local sample

**Out of date (December 1).** This file describes the November 30 sample, and its `/table`, `/plate/demo` and `/live` routes have since been removed. To run the current table, see the root `README.md` (`npm run table`, then `/table-mode`). The Checks section below still applies.

A Next.js / React / TypeScript prototype with one stored sample encounter. Microphone, camera, providers, hosted storage, authentication, and publication are not connected.

## Run locally

Use Node 22.14 or newer. With nvm installed, from the repository root:

```sh
cd web
nvm install
nvm use
npm ci
npm run dev
```

The default URL is [http://127.0.0.1:3000/table](http://127.0.0.1:3000/table). For the reviewed preview port, use `npm run dev -- --port 3100`, then open [the sample encounter](http://127.0.0.1:3100/table). Dev and production scripts bind to loopback and disable Next telemetry. No environment file or credentials are needed. This machine defaults to Node 18, so switch Node versions first; `.npmrc` rejects unsupported installs.

Use npm and the existing `package-lock.json`. No new dependencies were added for the encounter or tests. Generated `.next`, `next-env.d.ts`, and `node_modules` stay out of Git.

## What works

At `/table`, continue from the unrecorded warm-up into the sample notice. For each of meal A, meal B, listening A, and listening B, choose Show sample turn, then Done with sample turn. These display stored public paraphrases; speaking does not enter the app.

After both listening turns, inspect one authored food illustration with an independent listening layer. Hide/show the layer without changing the food. Crisp fish, Coconut–tomato sauce, and Vegetable Maggi buttons open one adjacent personal note. Selecting another detail replaces it; Close or Escape dismisses it and restores focus. No bitmap hit regions or food history retrieval are claimed.

Choose Name our plate, write together on a physical card, and confirm We've named our plate. This unlocks optional browsing of one fictional soup/bread plate. Select that plate for its overview, choose Meet the two stories for both sources in the same note, and use Plate overview, Close, or Back to our plate for their distinct actions. Finish sample preserves the own result in the current mounted page.

The replay uses in-memory React state only. Reload, Reset sample, or leaving and remounting the route starts over. There is no browser storage, save acknowledgment, durable record, digital title, QR link, or publication permission. Pass stops before reveal when evidence is missing; End sample has an explicit confirmation.

| Route | Current content |
| --- | --- |
| `/` | Sample route index |
| `/table` | Complete local click-through described above |
| `/plate/demo` | Independent static preview of the same public fish/Maggi rendering |
| `/operator` | Unauthenticated static capability list with no administrative actions |

All routes display a sample notice. Microphone and camera remain disabled by the response policy. No false Recording state, generation wait, or hosted-save message is shown.

## Data, assets, and contracts

`src/fixtures/public/` contains exact snapshots of only the two `contracts/v1/fixtures/renderings/` files. The test checks parity against those source files; update the two snapshots deliberately when a reviewed contract changes. No private encounter, evidence map, source segment, or raw transcript is imported into the runtime graph.

`src/lib/sample-data.ts` checks the supported v1/sample-only boundary and maps the public origins, listener responses, labels, and traces to the UI. This is a fixed-fixture adapter, not a general external-output validator. `encounter.ts` holds independent stage, capture-off, immutable food, story revision, physical naming, own contribution, archive selection, and note/request revision state. `notes.ts` checks request identity before resolving a note; no asynchronous note transport exists in this slice.

`public/samples/` holds two project-authored flat SVG illustrations created for this sample on November 30, 2026. They explicitly resolve the contracts' placeholder asset IDs; the original fixture media/provenance fields are retained unchanged. They are not generated participant results or verified recipes. Vegetable marks are nonspecific; no particular vegetables or regional identity are asserted. The separate pan motif is an authored cooking association. No storyboard crop, QR placeholder, or new media-generation call is used.

Type (build board v44, §1.3): Libre Caslon Text everywhere, Inter for tiny labels, Tiro Devanagari Marathi for Marathi, all loaded once through `next/font/google` in `src/app/layout.tsx` (SIL OFL). The app no longer uses Caveat; the copy in `src/assets/fonts/` stays only for the design-study build script. `AGENTS.md` contains Next's version-matched documentation guidance alongside the root ownership rules.

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
# All four in order:
npm run check

# Serve a successful production build:
npm start
```

The dependency-free Node tests cover stage/duplicate-command gating, missing turns, one frozen food asset with independent story revisions, note replacement and stale response rejection, naming/archive/return, end/Finish/reset semantics, supported sample versions/audiences, and public fixture parity. The server tests in `src/server/*.test.ts` run offline: `fetch` is mocked for MoMA, no Claude call is made, and no API key is read. They cover the spending ledger (reserve/settle, the $1.50 cap, no reset, a corrupt file blocking calls, unbilled release), exact-evidence quotes, SVG path/colour/component filtering, the both-seats rule, quotation demotion, motif evidence, title-match ordering, MoMA normalization, and request-id deduplication. Ledger tests write to a temporary file through `OUR_TABLE_LEDGER_FILE`; leave that variable unset in real use so spending stays in `web/.data/claude-ledger.json`.

`npm test` runs every `src/**/*.test.ts` file. Node 22.14 emits its experimental type-stripping warning while running these TypeScript tests.

ESLint runs separately from build. Current Next-bundled import/JSX-a11y/React plugins still declare ESLint 9 peer ranges, so npm prints warnings with ESLint 10. The reviewed lockfile installs without force/legacy flags and lint passes; see [Next's ESLint guidance](https://nextjs.org/docs/app/api-reference/config/eslint). Scripts use POSIX environment assignments for macOS/Linux. Direct Next CLI commands need `NEXT_TELEMETRY_DISABLED=1` too.

## Next boundary

This implements the local sample path from `../design/interface-spec.md` using public v1 renderings. It does not implement live session coordination, capture/transcription, image jobs, asynchronous error/retry transport, participant consent, persistence, a private operator service, or public access. Venue geometry and touch behavior remain untested on actual equipment. Those need separate authorization and the unresolved decisions in `../contracts/provider-readiness.md` and `../design/asset-plan.md`.

Official guidance checked for the scaffold remains applicable: [Next installation](https://nextjs.org/docs/app/getting-started/installation), [local fonts](https://nextjs.org/docs/app/api-reference/components/font#local-fonts), [telemetry](https://nextjs.org/telemetry), and [typescript-eslint support](https://typescript-eslint.io/users/dependency-versions/). This continuation also used the installed Next 16.4.6 Server/Client Components documentation in `node_modules/next/dist/docs/`.

Current validation and preview process details are in `../handoffs/foundation-status.md`.
