# Embroidered-linen table: before and after

Screenshots of `/table-mode` at 1920 × 1080 and `/live` at 390 px wide, before (`main` at 37c25c3) and after the embroidered-linen layer. The narrow captures are full-page.

## How these were made

- A headless Chrome script typed the fish and Maggi test stories into each turn and clicked through to the earlier-plate view.
- **The Claude responses were mocked.** The branch's dev server has no API key, so the status, compose, story and earlier-plates requests returned a fixed answer in the browser. That answer reuses the fish/Maggi plate that a real Haiku 5.5 encounter on `main` saved to `web/.data/plates.json` earlier on 30 November: its shapes, components, origins and paraphrased traces. The evidence quotes are made up from the typed test text. The two motifs (pan, leaf) and their "Mock motif" captions were added for the mock, because the saved plate had none.
- The status line says "mock (no call)" because the mocked status gave that model name. The real app shows the model and allowance there.
- Both before and after used the same mock data, so the only difference is the styling.

| Stage | File suffix |
| --- | --- |
| Warm-up: two empty settings and the candle | `01-warmup` |
| Left seat's listening turn: both meal turns have added colour | `04-listening-a` |
| All four turns done: dot borders, coloured cutlery, lit candle, blue hem | `05-waiting` |
| Reveal: the plate stitched in thread colours | `06-reveal` |
| A food detail's note open | `07-note-open` |
| Earlier plate view | `10-earlier` |
