# Deck captures

Screenshots of `/table-mode` in corner seating (the default), 1920 × 1080, light colour scheme, headless Google Chrome driven by [`capture.cjs`](capture.cjs). Made on 1 December 2026 from `main` at `28079a5`, after the food was repainted in gouache and coloured pencil (`web/src/components/painted-food.tsx`), against a local dev server with no `web/.env.local`. The page renders at twice the pixel density: full frames are saved at 1920 × 1080 and the `c0*` close-ups at 2×.

**They are staged.** Every `/api/live/*` request was answered inside the browser from [`fixtures.json`](fixtures.json), written by [`make-fixtures.mts`](make-fixtures.mts). No request reached Claude, MoMA or the plate store, and nothing was spent. The script prints the routes it answered: status, compose, story, plates (GET and POST).

| In the frames | Where it comes from |
| --- | --- |
| The app: placemats, settings, rims, candle, cloth, layout, copy | The real app on this branch |
| Typed turns | Our own two memories and answers, as typed for the 30 November run |
| The dish | The app's food library (`web/src/server/food-art.ts`) drawing forms, colours and positions chosen by hand, painted by `painted-food.tsx`. Not a Claude output, although the app's caption says "Drawn by Claude" |
| The two listening traces | Paraphrases Claude wrote in the logged 30 November typed run, reused |
| The link line quoted on slide 4 (not in any frame) | Fixture wording, written for the capture |
| 30 earlier pairs (cloth drawings, dishes on the open table) | Invented for the capture |
| Response delays | 3 s for the dish and 5 s for the listening layer, matching measured runs |

Two things are hidden with a style tag: the Next.js dev badge, and the status line's allowance sentence (its dollar figures would come from the fixture, not a ledger). "Microphone off · typed mode" stays visible.

| File | Step |
| --- | --- |
| `t01-warmup.png` | Q1 warm-up, both mats empty |
| `t02-meal-turn.png` | Q2, left seat typing its meal memory |
| `t03-good-news.png` | Q3, spoken only; the dish is drawn meanwhile |
| `t04-listening-turn.png` | Q4, left seat typing; neither rim painted yet |
| `t05-rims-painted.png` | Both Q4 answers done; both rims painted, "Your plate is ready" |
| `t06-dish-in-both-plates.png` | Reveal: dish in both plates, each seat's trace and drawing |
| `t07-layer-hidden.png` | Same, listening layer hidden |
| `t08-naming.png` | "Write it together on the paper card" |
| `t09-finished-table.png` | Named and saved; earlier dishes on the open table |
| `t10-earlier-dishes-brought-over.png` | Two earlier dishes brought to the corner |
| `c01-our-dish.png` | Close-up, 2×: the right seat's setting with our pair's dish |
| `c02`–`c05-earlier-dish.png` | Close-ups, 2×: four staged earlier dishes brought to the corner |

No key, token, `.env` contents, URL bar, network panel or notification appears in these frames.

## Recapture

No key and no cost. From the repo root, with Node 22 and Google Chrome:

1. Start this checkout's app with no `web/.env.local`: `npm run dev -- --port 3217` in `web/`.
2. Install the driver outside the repo: `npm i --prefix <scratch-dir> playwright-core`.
3. Regenerate the fixtures if you changed them, then capture:

   ```bash
   node --experimental-strip-types presentation/captures/make-fixtures.mts
   ```

   ```bash
   NODE_PATH=<scratch-dir>/node_modules BASE=http://127.0.0.1:3217 node presentation/captures/capture.cjs
   ```

4. Check each PNG, then rebuild the deck (`presentation/README.md`). The crops in `build/prepare_assets.py` assume corner seating at 1920 × 1080; adjust them if the layout moves.

Earlier captures are in Git history: the November 30 typed run with Claude (stitched style, side-by-side layout), and the first corner-seating set from PR #23 (embroidered food, before PR #22).
