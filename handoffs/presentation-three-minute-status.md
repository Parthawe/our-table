# Three-minute presentation handoff

December 1, 2026. Local delivery only. No publication, merges, provider calls or organizer messages.

## Completed

- Six-slide standalone browser presentation, `presentation/our-table-three-minute.html`.
- Matching six-page 16:9 PDF backup, `presentation/our-table-three-minute.pdf`.
- Suggested two-person speaker script: 346 words, 170 seconds allocated plus 10 seconds of margin. This has not been rehearsed aloud.
- Fresh captures from main `63de887` in an isolated copy, with no environment files or visitor data. Every API response was mocked; external browser requests were blocked. Fictional fixtures are labelled on every slide.
- Current corner seating, cloth without placemat cards, real museum rims, shared food in both plates, story note beside the plate, physical-paper naming, staggered earlier-dish grid after the save choice. The package does not claim earlier dishes open their source stories in current corner mode.
- Caveat and every image embedded in the HTML. Byte-for-byte font check; actual FontFace loaded. No remote font, library, provider or runtime dependency.

## Verification

Browser checks passed through HTTP on loopback and as an offline file. One HTTP document request, no external assets. All six slides rendered; keyboard/button navigation, bounds, Space, Home/End, notes, help, timer, reset and hidden controls checked. Full slide fits at 1920×1080, 1366×768, 1024×768 and 390×844. The source check and export script is `presentation/build/check-browser-presentation.mjs`.

The final PDF has six pages at 1152×648 points (16:9), with self-contained Caveat glyph streams, embedded body-font programs and no PDF JavaScript. All pages were rasterized and visually reviewed. No full application test suite was rerun because application code did not change.

## Before use

Parth and Alfonssette rehearse aloud and choose the speaker split. Replace the prototype-status paragraph only after physical or participant testing actually happens.

The package is ready for static hosting but has no new external URL. Creating a publicly reachable URL was excluded by the user’s instruction not to publish. Once a destination is approved, upload the standalone HTML and PDF, then check the actual URL on another computer and the organizer’s shared setup. A Drive HTML preview may sanitize scripts; use a browser-readable PDF link if that is the chosen delivery route.

Download the HTML and PDF as local backups before the event. No application server or live model is needed to present them. The ViewSonic, microphone routing, physical card/pen and venue-network QR still require a separate hardware rehearsal. No new hardware success is claimed by this presentation.

The old `our-table-final.pptx` and `our-table-final.pdf` remain historical files, clearly identified in `presentation/README.md`. The current deliverables use the `our-table-three-minute` prefix. No existing deck binaries were deleted or overwritten.
