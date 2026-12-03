# Recover the phone code without repeating the encounter

December 2, 2026. Based on main `21e50a3`. One isolated branch/PR; no merge or deployment.

The phone code has pending, timed-out, error and ready states. Retry repeats only the image/code request against the saved plate. Automatic clear waits for a ready code and then uses touch inactivity. Pending/error states offer Finish.

## Validation

- `npm run check`: lint, type checking, 192 Node tests and production build. Provider keys cleared.
- `node --experimental-strip-types scripts/check-facing-qr-recovery.mjs`: offline browser regression with fictional data and intercepted API responses.
- `git diff --check`.

Browser checks cover a held request, failure, retry, one save/compose, and extending the ready-code window by touch. Real phone scanning and venue Wi-Fi remain untested.

No provider calls, real visitor data, microphone capture or account changes. Other facing-table fixes touch the same component and should be checked together before merging.
