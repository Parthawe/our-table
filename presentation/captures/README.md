# Deck captures

Real screenshots of the running app, 1920 × 1080, light colour scheme, headless Google Chrome driven by [`capture.cjs`](capture.cjs). All thirteen come from one typed encounter on **30 November 2026, 23:10–23:11 UTC (6:10 p.m. EST)** against the dev server on `main` at `http://127.0.0.1:3100`, route `/table-mode`, with Claude Haiku 5.5 and the MoMA token loaded.

What is real in them: the plate drawing, the listening layer, the food note and the MoMA picks were produced by Claude during that run. What is not: the typed turns were written for this capture by Claude (the session building the deck) from our own two memories as recorded in `handoffs/claude-continuation.md`. Parth and Alfonssette did not type them. Nothing is spoken; the microphone is off.

The Next.js dev-mode badge is hidden with a style tag at capture time. Nothing else is edited.

| File | Route and step | Shows |
| --- | --- | --- |
| `01-start.png` | `/table-mode`, warm-up | "What did you eat today?", two empty settings, "Microphone off · typed mode" |
| `02-typed-meal-turn.png` | Meal memory, left seat, before Done | Fish memory typed in the box |
| `03-typed-listening-turn.png` | Listening response, left seat, before Done | "What stayed with me…" and "Claude is drawing your plate…" |
| `04-waiting.png` | Waiting, right after the last Done | Food illustration and listening layer job lines |
| `05-plate-layer-shown.png` | Reveal, layer shown | Plate, two traces with seat attribution, motif and caption |
| `06-plate-layer-hidden.png` | Reveal, layer hidden | Same plate, "The listening layer is hidden. The food illustration is unchanged." |
| `07-food-note.png` | Reveal, first food detail open | Fried fish note: source paraphrase, typed words, what the right seat noticed, interpretation |
| `08-naming.png` | Naming | "Write it together on the paper card." |
| `09-save-choice.png` | After "We've named our plate" | "Leave our plate on the table for the next pairs?" (the script then chose "Keep it just for us", so nothing new was saved) |
| `10-moma-shelf.png` | Find our plate at MoMA | Three works Claude chose from title-search results, with the interpretation label |
| `11-moma-note.png` | MoMA, first work open | Charles Nègre, *The Coconut Merchant*, c. 1852, "See it on moma.org" |
| `12-earlier-plate.png` | Meet an earlier plate, overview | A plate saved at 5:05 p.m. EST the same day by our own earlier test run, both seats agreeing. Not a visitor's plate |
| `13-earlier-plate-stories.png` | Earlier plate, "Meet the two stories" | Both origin paraphrases and what each partner noticed |

Timing and cost from this run, read from `web/.data/claude-ledger.json`: the plate and listening layer were ready 47 seconds after the last Done (46 seconds in the previous run); compose $0.0054, listening layer $0.0007, MoMA pick $0.0005, about $0.0067 for the pair.

Before using any still: no key, token, `.env.local` contents, URL bar, network panel or notification appears in these frames. The status line shows the model id and the pilot allowance, which is fine to show.

## Recapture

One recapture is one real encounter: about a cent, inside the $1.50 ledger cap. Don't run it during rehearsal unless that is decided separately.

1. Start the app from the checkout you want to show (for example `npm run dev -- --port 3100` in `web/`). Don't edit files in that checkout during the run: a dev-server reload mid-run loses the encounter (this happened once on 30 November).
2. Install the driver outside the repo: `npm i --prefix <scratch-dir> playwright-core`. It needs Node 20 or newer and Google Chrome.
3. From the repo root:

   ```bash
   NODE_PATH=<scratch-dir>/node_modules BASE=http://127.0.0.1:3100 node presentation/captures/capture.cjs
   ```

4. Check each PNG for secrets and notifications, then rebuild the deck (`presentation/README.md`). If the plate or traces change, update the quoted traces, works and timings in the slides and speaker notes to match.

If the app's look changes (the embroidered-linen restyle), recapture so the deck matches what is on the table.
