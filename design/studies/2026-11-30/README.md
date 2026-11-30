# Design studies, 30 November 2026

Seven hand-drawn boards to start the table's visual system from. Each board has an SVG source and a 1600 px wide PNG. All drawing is authored SVG geometry; no image-generation service was used. Caveat is embedded in every SVG from `web/src/assets/fonts/Caveat-Variable.ttf` (SIL OFL 1.1). The supporting face, Avenir Next, is referenced by name and renders only where it is installed (macOS).

These are studies. They do not change the app, and nothing here has been tested on the venue screen.

## Boards

| Board | What it shows | Decision it asks for |
| --- | --- | --- |
| [01 Palette and type](01-palette-and-type.png) | Eight named colours with hex, role and measured contrast; Caveat for prompts, traces and note headings beside Avenir Next for body, labels, buttons and status. | Adopt the palette, including Terracotta for the left seat and Curry leaf for the right, and choose the supporting face. |
| [02 Table layout](02-table-layout.png) | The table from above: two seats on the near edge, plate, listening ring, reserved note area, selectors, capture status, primary action in the shared reach zone, card and pen on the rim. | Keep the plate ahead of the left seat and the note ahead of the right, or centre the plate and open the note on the touched side. |
| [03 Start screen](03-start-screen.png) | "What did you eat today?", two empty place settings on a muslin runner, Microphone off, Continue at the centre of the near edge. | Approve the attract screen's tone and decoration level (runner, hem, two leaves). |
| [04 Shared plate with listening layer](04-shared-plate-with-listening-layer.png) | Fish and Maggi drawn top-down, one trace per source with seat labels and motifs, the Maggi selected and its note open. | Place each food on its source seat's side of the plate, and accept the density of one trace and one or two motifs per source. |
| [05 Motif library](05-motif-library.png) | Pan, spoon, pot, steam, leaf, cup, flame and fork in one pen, at 170, 48 and 32 px, with the evidence rule for each. | Adopt this line style to replace `PanMotif` in `web/src/components/sample-encounter.tsx`, and confirm the seat-colour wash rule. |
| [06 Language and translation](06-language-and-translation-concept.png) | Concept, not adopted. Seat language tags, the speaker's caption with a partner translation beneath, food names kept as spoken, a bilingual trace after reveal, and the risks. | Decide whether translation is worth a provider dependency and the harms listed, and if so, which languages to support first. |
| [07 MoMA shelf](07-moma-shelf.png) | After naming: collection works whose titles share a food with the plate, shown as postcards beside it, one placeholder record open. All artwork and record fields are grey placeholders. | Keep the postcard metaphor and title-word matching, and decide where the shelf sits relative to earlier-plate browsing. |

## Files

- `NN-name.svg` and `NN-name.png`: the boards. The SVGs are generated; edit the build script rather than the SVG.
- `motifs/*.svg`: the eight motifs as standalone 100 × 100 line drawings using `currentColor`.
- `build/`: `common.py` (palette, type measurement, hand-drawn line helpers), `art.py` (motifs, plate, place settings), `build.py` (boards and PNG export). Rebuild with `python3 design/studies/2026-11-30/build/build.py`; it needs `fontTools` and Google Chrome, and makes no network requests.

## Open questions for Alfonssette

1. Seat colours: are Terracotta for the left seat and Curry leaf for the right the right pair, and should they appear anywhere beyond labels, tags and motif washes?
2. Plate position: should whose meal it is also be where it is on the plate (fish toward the left seat, Maggi toward the right), or should the generated composition decide?
3. Layout fairness: the note sits ahead of the right seat. Should it open on the side of whoever touched the food, and does that break the rule that the plate never moves?
4. Supporting face: Avenir Next only works if the table runs on a Mac. Should we compare Source Sans 3 and Atkinson Hyperlegible on the real screen?
5. Decoration: is the stitched hem plus muslin runner the right amount of cloth, or should the start screen be quieter still?
6. Motifs: which of the eight do the two example stories actually support, and which new ones would visitors' stories need first?
7. Translation: which languages do you expect at the venue? Caveat has no glyphs for scripts such as Devanagari, Arabic or Chinese. Would a typed-sans trace in those scripts be acceptable?
8. Translation: who could check a translated memory for harm before it is shown, if anyone, and is live translation still worth it without that check?
9. MoMA shelf: is matching on title words honest and interesting enough, or should matches be curated by hand? Who confirms each match and the rights to show the image?
10. MoMA shelf: should the postcards appear only after naming, alongside "Explore an earlier plate", or replace it?
