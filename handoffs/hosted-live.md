# Real-time Our Table on a web link (Render)

December 1, 2026. Parth asked for the real experience on a link, not the stored sample, hosted somewhere other than Vercel, with free browser speech.

GitHub Pages (https://parthawe.github.io/our-table/) stays the stored sample. Pages serves only fixed files, so it has nowhere safe to keep a Claude key. The real version runs on Render's free web service, using `render.yaml` at the repository root.

## What the hosted copy does

- **Live mode works:** `/table-mode` (side-by-side or corner) and `/live`, with Claude Haiku 5.5 composing the plate and listening layer, and MoMA matching.
- **Listening:** each turn is heard by the browser's own speech recognition (Web Speech API). It needs no key and costs nothing. In Chrome the audio goes to Google to be turned into text, and the consent text on the notice screen says so. It uses the computer's default microphone, so it can't separate the two seats' channels; whoever speaks during a turn is transcribed. People can still type instead. If `DEEPGRAM_API_KEY` is ever set, Deepgram is used instead. In that case keep only a small prepaid balance in the Deepgram project with automatic reload off: the browser holds the stream open with a short-lived token, so the server can't enforce the 4-minute turn cap, and the prepaid balance is the only real limit.
- **Open to everyone (December 2):** `OUR_TABLE_OPEN=1` (set in `render.yaml`) makes the site public at `https://saidoverdinner.com`, with no passcode. The API keys stay on the server. Paid requests (the dish, the story, MoMA search, speech tokens) are limited to 24 per visitor and 240 in total per hour (`web/src/server/visitor-limit.ts`), on top of the Claude ledger's cap. The ledger and the limits live in memory and on Render's temporary disk, so they reset whenever the free instance restarts; the Anthropic Console spend limit below is the real backstop.
- **Passcode:** without `OUR_TABLE_OPEN`, every page and request needs the shared passcode, through the browser's sign-in prompt (any user name). Without `OUR_TABLE_PASSCODE` the host then refuses everything (503).
- **Nothing is kept:** plates are never saved on the host. The save question is skipped, and "Meet an earlier plate" shows the fictional example.

## Spending: read before deploying

The $1.50 Claude ledger lives in a file. Render's free service loses its files whenever it restarts, including after 15 idle minutes and on every deploy, so **on Render the in-app allowance resets**. It still stops runaway use within one session, but it is not the real cap.

The real cap must be set in the Anthropic Console: give the workspace that holds this key a monthly spend limit of a few dollars. Keep the passcode private too. Each encounter costs about one cent on Haiku 5.5.

## Set up (Parth, about 10 minutes)

1. In the Anthropic Console, set a spend limit on the workspace for this key.
2. Sign up at render.com with GitHub. Choose **New → Blueprint**, pick `Parthawe/our-table`, and accept `render.yaml`.
3. When Render asks, enter `ANTHROPIC_API_KEY`, `MOMA_API_TOKEN` and a passcode for `OUR_TABLE_PASSCODE`. Type them into Render only, never into chat, Git or a Doc.
4. Wait for the first deploy (a few minutes), then open `https://<service-name>.onrender.com/table-mode` in Chrome. Enter any user name and the passcode, then allow the microphone when asked.

The free service sleeps after 15 idle minutes, and the first visit after that takes about a minute to wake. Every push to `main` redeploys.

## Local use is unchanged

On the installation Mac, `npm run table` runs the production build with saved plates and keepsake QR codes (see the root README). Browser speech is on there too unless `OUR_TABLE_BROWSER_SPEECH=0`, and Deepgram takes over if its key is set.
