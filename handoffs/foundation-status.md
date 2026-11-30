# App foundation status

Completed November 30, 2026. Scope: `web/**` and this status file. Ready for review of the local scaffold, before the participant-flow integration.

## Delivered

- Local Next.js App Router / React / TypeScript app under `web/`, with npm and `package-lock.json`.
- Routes `/`, `/table`, `/plate/demo`, and `/operator`, plus a useful 404 page. All share explicit sample-data labeling and state that no live recording or generation occurs.
- `/table` has the unrecorded warm-up and a short description of the adopted sequence. It has no Begin/Done/capture controls or simulated encounter progress.
- `/plate/demo` separates a fictional food-composition description from fictional source and listener summaries. No image is generated; the illustration area says it is not connected. The demo is a standalone preview, not an archive bypass in a working encounter.
- `/operator` is an unauthenticated static shell with no administrative actions. Its limits are visible on the page.
- Genuine, self-hosted Caveat for the wordmark. Official upstream revision, SHA-256, and unmodified OFL 1.1 license are in `web/src/assets/fonts/`. Readable body text uses system sans-serif.
- Plain responsive CSS, semantic headings, visible keyboard focus, skip navigation, and reachable links. No component library, generated media, decorative dashboard elements, or staged fake loading.
- Loopback-bound dev/start scripts and telemetry opt-out for all scripted Next invocations. Current response headers disable microphone and camera; authorized future capture work must deliberately revise that policy.
- Local install/run/check instructions and official framework references in `web/README.md`.
- Next's generated version-matched documentation guidance in `web/AGENTS.md`, created during the dev smoke check. Root instructions remain in force.

## Versions and validation

Checked official Next installation, ESLint, local-font, and telemetry guidance, plus typescript-eslint support guidance and npm metadata on November 30, 2026. Current packages selected: Next `16.4.6`, React / React DOM `19.3.1`, TypeScript `6.0.3`, ESLint `10.16.0`, and matching Next lint config. The installed parser does not support TypeScript 7; an initial lint attempt with it failed, then passed after pinning supported TypeScript 6.0.3. ESLint 10 avoids the now-EOL ESLint 9 line.

Executed from `web/` with Node `22.14.0` and npm `10.9.2`. This machine's default shell is Node `18.20.4`, so checks used `PATH=/usr/local/bin:$PATH`; normal setup should use `nvm use` from `web/`. `.nvmrc` selects Node 22 and `engine-strict` catches incompatible installs.

| Check | Result |
| --- | --- |
| `npm ci --no-fund` | Passed from the lockfile; 343 packages installed; audit reported zero known vulnerabilities at the time of the check. |
| `npm run check` | Passed: ESLint with zero warnings, generated route types plus `tsc --noEmit`, then production build. |
| `npm start -- --port 3100` | Started successfully on `127.0.0.1`; all four requested routes returned HTTP 200. |
| One-off Node fetch/assert smoke checks | Verified the shared sample notice and microphone/camera policy on every route, fictional labeling on the plate, operator disclaimer, locally served font HTTP 200, and HTTP 404 for `/missing` and `/plate/unknown`. |
| `npm run dev -- --port 3101` | Started successfully; `/table` compiled and returned HTTP 200 with the static microphone-off label. |
| Browser review in Chrome | Inspected entry/table/plate at the desktop viewport and all four pages at 390 × 844. Narrow layouts wrap without visible horizontal overflow; the plate stacks into one column. Navigation links worked. |
| Keyboard and recovery review | First Tab reveals Skip to content; Enter moves focus to `main`. Missing-page recovery link is present. No app console warnings/errors observed; one unrelated browser-extension warning appeared. |
| `git diff --check` | Passed for tracked changes; new app files were also read/reviewed. No Git mutation performed. |

Clean installation emits peer-range warnings from Next's bundled import, JSX accessibility, and React lint plugins, which still declare ESLint 9 ranges. Next's official documentation calls out this ESLint 10 caveat. npm 10 installs successfully without force/legacy flags, and lint runs successfully. No separate automated test framework was added for these static shells.

## Limits and next dependency

This is an installable, runnable foundation. It does not implement session progression, recording, transcription, providers, image jobs, note interactions, physical-name completion, archive selection, QR access, persistence, permission collection, authentication, or publication. There are no credentials, live visitor stories, recordings, or transcripts. Runtime UI uses only bundled static content. No service was activated or deployed, and no paid request was made.

The app-local fixture is explicitly provisional; it is not the shared schema. Next, review `contracts/**` and `handoffs/voice-ai-status.md` when that handoff is complete, then adapt the versioned rendering/session models and synthetic fixtures at the app boundary. Keep private session/turn fixtures out of public rendering paths. Review `design/interface-spec.md`, `design/asset-plan.md`, and `handoffs/table-experience-status.md` before replacing these plain shells with encounter states and assets. Do not overwrite either chat's work.

The integration slice must preserve one food image requested after both memories, listening-driven story updates independent of that image, capture stopping after listening, one note beside the dish, physical-card naming, and earlier-plate discovery only after naming. A fixed `/plate/demo` preview is not a complete keepsake URL or access-control design. Provider access/costs, actual equipment, retention/sharing terms, and production operator authentication remain unresolved.

No root files or other chats' files were edited. No branch changes, staging, commits, pushes, resets, stashes, worktrees, or messages to other chats. The setup chat can review and handle Git for the scoped files. Verification servers are stopped after review; use the documented run commands to restart.
