# Real-time Our Table on a web link (Render)

December 1, 2026. Parth asked for the real experience on a link, not the stored sample, hosted somewhere other than Vercel, with free browser speech.

GitHub Pages (https://parthawe.github.io/our-table/) stays the stored sample. Pages serves only fixed files, so it has nowhere safe to keep a Claude key. The real version runs on Render's free web service, using `render.yaml` at the repository root.

## What the hosted copy does

- **Address:** `https://saidoverdinner.com` (Cloudflare DNS, CNAMEs for the root and `www`, DNS only, pointing at `our-table-xpf3.onrender.com`; Render issues the certificate). `www` and plain `http` redirect to it. The Render address keeps working.
- **Live mode works:** `/table-mode` is the face-to-face table (storyboard v3), with Claude Haiku 5.5 painting the dish and writing the symbols, the cue line, the plate messages and the bubbles, plus MoMA matching. `/replay` plays an authored pair and makes no calls.
- **Listening:** each turn is heard by the browser's own speech recognition (Web Speech API). It needs no key and costs nothing. In Chrome the audio goes to Google to be turned into text, and the consent text on the notice screen says so. It uses the computer's default microphone. The plates' glow reads each channel of the chosen input, but transcription always hears the system input, so set the Mac's sound input to the receiver (the microphone check after Allow warns when they differ). Without a microphone, each person types their meal in a few words before the plate is painted, and the plate messages fall back to "Someone listened. That counts." If `DEEPGRAM_API_KEY` is ever set, Deepgram is used instead. In that case keep only a small prepaid balance in the Deepgram project with automatic reload off: the browser holds the stream open with a short-lived token, so the server can't enforce the 4-minute turn cap, and the prepaid balance is the only real limit.
- **Open to everyone (December 2):** `OUR_TABLE_OPEN=1` (set in `render.yaml`) makes the site public at `https://saidoverdinner.com`, with no passcode. The API keys stay on the server. Paid requests (the dish, the story, MoMA search, speech tokens) are limited to 60 per visitor and 240 in total per hour (`web/src/server/visitor-limit.ts`), on top of the Claude ledger's cap. The ledger and the limits live in memory and on Render's temporary disk, so they reset whenever the free instance restarts; the Anthropic Console spend limit below is the real backstop.
- **Passcode:** without `OUR_TABLE_OPEN`, every page and request needs the shared passcode, through the browser's sign-in prompt (any user name). Without `OUR_TABLE_PASSCODE` the host then refuses everything (503).
- **Nothing is kept:** plates are never saved on the host. The ring of earlier plates starts with the fictional examples, labelled as examples on screen. A plate a pair keeps joins the ring in that browser only and is gone on reload; there is no QR keepsake online. The operator page redirects to the home page on the open site.

## Spending: read before deploying

The $1.50 Claude ledger lives in a file. Render's free service loses its files whenever it restarts, including after 15 idle minutes and on every deploy, so **on Render the in-app allowance resets**. It still stops runaway use within one session, but it is not the real cap.

The real cap must be set in the Anthropic Console: give the workspace that holds this key a monthly spend limit of a few dollars. A pair's visit makes about twenty small Claude requests (the dish, the lines, and the symbols as people talk) and costs a few cents on Haiku 5.5.

## Set up (Parth, about 10 minutes)

1. In the Anthropic Console, set a spend limit on the workspace for this key.
2. Sign up at render.com with GitHub. Choose **New → Blueprint**, pick `Parthawe/our-table`, and accept `render.yaml`.
3. When Render asks, enter `ANTHROPIC_API_KEY`, `MOMA_API_TOKEN` and a passcode for `OUR_TABLE_PASSCODE`. Type them into Render only, never into chat, Git or a Doc.
4. Wait for the first deploy (a few minutes), then open `https://<service-name>.onrender.com/table-mode` in Chrome. Enter any user name and the passcode, then allow the microphone when asked.

The free service sleeps after 15 idle minutes, and the first visit after that takes about a minute to wake. Every push to `main` redeploys.

## Local use is unchanged

On the installation Mac, `npm run table` runs the production build with saved plates and keepsake QR codes (see the root README). Browser speech is on there too unless `OUR_TABLE_BROWSER_SPEECH=0`, and Deepgram takes over if its key is set.

## Check what's deployed

`https://saidoverdinner.com/api/version` returns the deployed commit and when the server started, for example `{"commit":"1f38ecb","startedAt":"…"}`. Compare the commit with the latest on `main` (`git log -1 --format=%h origin/main`). A deploy takes a few minutes after a merge; Render's dashboard shows its log if it fails. The server logs how many symbols Claude proposed and how many were drawn (counts only, never words).

Before a demo or the jury: open that address about two minutes ahead, so the service is awake, then open `/table-mode` and run one pair through to the finished plate.
