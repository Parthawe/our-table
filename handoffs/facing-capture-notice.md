# Explain capture and let either person stop

December 2, 2026. Based on main `21e50a3`. One isolated branch/PR; no merge or deployment.

Both seats see which questions are transcribed, which services process them, and what the keep choice saves. Per-seat status follows capture state and Stop listening releases the input.

## Validation

- `npm run check`: lint, type checking, 191 Node tests and production build. Provider keys cleared.
- `node --experimental-strip-types scripts/check-facing-capture-notice.mjs`: offline browser regression with fictional data and intercepted API responses.
- `git diff --check`.

Browser checks cover both notices, declining, and stopping synthetic input. Actual venue hardware remains untested.

No provider calls, real visitor data, microphone capture or account changes. Other facing-table fixes touch the same component and should be checked together before merging.
