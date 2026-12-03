# Finish without saving from either seat

December 2, 2026. Based on main `21e50a3`. One isolated branch/PR; no merge or deployment.

Either person can finish privately before saving, including after the other has agreed. A private finish cancels queued Keep progression and clears the table without save or phone requests.

## Validation

- `npm run check`: lint, type checking, 189 Node tests and production build. Provider keys cleared.
- `node --experimental-strip-types scripts/check-facing-private-finish.mjs`: offline browser regression with fictional data and intercepted API responses.
- `git diff --check`.

Browser checks cover both seats, partial consent and a last-tap race, with fictional typed fallback and all APIs mocked.

No provider calls, real visitor data, microphone capture or account changes. Other facing-table fixes touch the same component and should be checked together before merging.
