# Our Table: three-minute presentation

Updated December 1, 2026 for the confirmed three-minute slot, shared laptop and web-link requirement. These are local drafts. Nothing has been published, merged or submitted.

## Use these files

| File | Purpose |
| --- | --- |
| [our-table-three-minute.html](our-table-three-minute.html) | Primary presentation: six slides, with Caveat and all images embedded. Opens in a browser from a static web link or a downloaded local file. No app server, provider, microphone permission, installed font or internet connection needed after download. |
| [our-table-three-minute.pdf](our-table-three-minute.pdf) | Matching six-page, 16:9 backup. Fonts embedded; no scripts or app dependency. |
| [three-minute-speaker-notes.md](three-minute-speaker-notes.md) | Suggested two-speaker script, with 170 seconds allocated and 10 seconds for transitions. This is a pacing plan, not a measured spoken rehearsal. |
| [renders-current/](renders-current/) | Current slide previews and local verification record. |
| [captures/current/](captures/current/) | Fresh captures from current main at `63de887`, with authored fictional fixtures and all APIs mocked. |

The older `our-table-final.pptx`, `our-table-final.pdf`, `renders/` and the legacy build scripts are historical five-minute materials. They have not been updated to this version. Do not submit them or run the old deck rebuild for this presentation.

## Six slides

1. Our Table, current corner-seating layout: 0:00–0:20.
2. Meal memories, fish and vegetable Maggi: 0:20–0:50.
3. One shared dish, composed from the authored food library: 0:50–1:20.
4. The listening response and a readable close view of its story note: 1:20–1:55.
5. Naming with a pen on a physical card: 1:55–2:20.
6. Earlier dishes after the save choice, and honest prototype status: 2:20–2:50.

Museum borders are independent selections that fade in after listening. The presentation does not claim they are generated from the story. Earlier dishes are the current staggered grid with food labels, not the retired slide-to-corner or story-opening behavior. The physical card is a required prop; no staged photograph or automatic digitization of its name is claimed.

## Presenting

Open the HTML in Chrome or Edge. Use Right arrow or Space to advance, Left arrow to go back, Home/End for first/last. Click Full screen or press F. H hides or restores the controls. T starts/pauses the timer; R resets the deck and timer. N shows rehearsal notes on the same screen: keep them hidden for the audience. The slides advance manually. Escape hides notes or exits full screen.

If the organizer’s browser blocks HTML scripts, use the PDF in full-screen presentation mode. Download both files in advance and bring copies on the presenting machine or an approved removable drive. The PDF contains the same six slides, with no controls or speaker notes.

## Getting a web link, without confusing a draft with publication

The HTML is one portable static file. It can be served by an approved static host at any path, with no relative asset files. This task tested it through a loopback web server and as an offline `file://` document. It did not create an external URL, alter GitHub Pages or change cloud sharing.

After Parth approves the destination, place the HTML and PDF there and supply the two direct URLs. A Drive preview of an HTML attachment may not execute its controls; do not treat an upload or a preview as a tested presentation link. A browser-readable PDF link is the safer alternative if the host sanitizes HTML.

Before submission, test the actual external link on the organizer’s shared laptop or a second computer, in a signed-out browser where appropriate. Confirm download/presentation access, screen scaling and full screen. The final destination and venue setup remain unverified.

## Credits

Caveat: SIL Open Font License, included in `fonts/OFL.txt`. Tablecloth: ambientCG Fabric019, CC0, as recorded in `web/public/textures/README.md`. Rims: NGA 1943.8.7221 and Met 13.206.3, 17.99, 29.100.310, documented with source URLs in `web/public/rims/README.md`.

The captures use `web/src/lib/replay.ts` authored memories, composition and paraphrases. They are not records of visitors or new model output. Each slide carries a staged-test label. The captures were made in an isolated copy of `63de887` without environment files, with every API mocked and external browser requests blocked. No raw recordings or private stories are included.

## Rebuild and checks

1. For new table captures, start an isolated copy of the app without environment files on loopback port 3237. Do not start the shared live installation. Run `node --experimental-strip-types presentation/build/capture-three-minute.mjs` using Node 22.14+.
2. Run `presentation/build/build-browser-presentation.py` with Python and Pillow. It uses existing local captures and font assets; no network.
3. Serve only `presentation/` with a local static server on loopback port 3238. Run `node presentation/build/check-browser-presentation.mjs`. It checks navigation, notes, timer, reset, screen fit, embedded font bytes, absence of external asset requests, and offline file opening; it also exports the PDF and slide PNGs using installed Chrome.
4. Render the final PDF and inspect all six pages. Rehearse aloud with both speakers; shorten the script if it runs long.

Application code is unchanged. No new runtime dependencies were added to `web/`.
