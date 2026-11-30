# Local sample integration acceptance

November 30, 2026. The foundation chat completed this local sample review. The setup chat reviewed its implementation and handoff, reran the seven state/fixture tests and all contract checks, and verified the running route's HTTP response and capture policy. Detailed browser observations, exact commands, and limits are in [the foundation handoff](../handoffs/foundation-status.md).

## The user-visible path

1. Enter /table and see sample-only labeling, microphone off, and the food-today warm-up.
2. Move through both stored meal memories and both stored listening responses, with clear source attribution. Every step says it is a sample; no active recording claim appears.
3. Inspect a complete sample plate. Its food illustration stays stable while the separately rendered listening layer is shown or changed. No new image request or fake wait is needed.
4. Open food-detail personal notes. Only one note appears beside the dish, with Close and a new-detail switch. Image geometry need not be guessed; labeled detail buttons can provide equivalent selection.
5. Confirm naming on the physical paper card. Do not collect typed participant names or pretend the handwritten title was digitized.
6. Only after naming, explore one fictional earlier encounter, open its overview and two source stories, then return to the exact own result.
7. Reset the sample deliberately. Reload behavior must reflect actual in-memory or browser-only persistence, including unavailable-storage recovery if used.

## State invariants

- Microphone/camera remain blocked and no permission is requested.
- No Claude, transcription, image-generation, database, account, or public hosting traffic.
- Private encounter fixtures and transcript segments do not enter the client bundle.
- Earlier selection does not overwrite the current contribution. Changing a note or dish invalidates earlier pending responses.
- No claimed hosted saving, public approval, stable keepsake URL, functional QR, or authenticated operator surface unless it actually exists within authorized scope.
- Fictional content remains labeled in the selected dish and its origin note.
- Both the food image and listening story layer are required for the sample result; food-only is not treated as the adopted finished concept.

## Meaningful verification

Run app lint/type/build, contract checks, and tests that exercise stage gating, note transitions, immutable food-image identity, naming/archive/return, and reload/reset if implemented. Review the actual local interface with keyboard and a narrow viewport. Include a missing/empty archive or safe reset path where meaningful. Record observed behavior rather than treating this checklist as a passed test.

## Delivery evidence

The foundation status records implemented behavior, passing checks, sample-only limitations, local server URL/process details, and the next real-pipeline dependencies. The setup chat handles the reviewed integration's private-repo checkpoint. No production deployment is included.
