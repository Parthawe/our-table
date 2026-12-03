# Drain outgoing speech before handing over

December 2, 2026. Based on main `21e50a3`. One isolated branch/PR; no merge or deployment.

A swipe or operator advance now finishes the outgoing recognizer, consumes its final phrases under the outgoing speaker, then hands over. Reset cancels pending handoffs.

## Validation

- `npm run check`: lint, type checking, 192 Node tests and production build. Provider keys cleared.
- `node --experimental-strip-types scripts/check-facing-speech-attribution.mjs`: offline browser regression with fictional data and intercepted API responses.
- `git diff --check`.

Delayed final results were checked with a synthetic audio stream and fake browser recognition. No physical microphone or paid service was used.

No provider calls, real visitor data, microphone capture or account changes. Other facing-table fixes touch the same component and should be checked together before merging.
