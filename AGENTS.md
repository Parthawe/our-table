# Our Table project instructions

Updated December 1, 2026. For what's left before the December 4, 1 p.m. deadline, read `handoffs/submission-checklist.md` first.

## Current authorization

- **Building and changing the app** in `web/` is authorized, one change per branch and pull request. Parth merges; don't merge to `main` without his word.
- **Claude calls:** Parth approved Claude Haiku 5.5 for live encounters and testing within the app's $1.50 cumulative ledger (`web/src/server/ledger.ts`). Don't raise the cap.
- **Speech:** Chrome's built-in recognition is the default (D21). Deepgram code exists with a $2 ledger; the first Deepgram call needs Parth's go-ahead (`planning/30-live-speech-capture.md`).
- **Public copy:** the repository and the GitHub Pages replay (https://parthawe.github.io/our-table/) are public. Pages redeploys on every push to `main`. It replays authored test encounters only.
- **Hosted live table:** `render.yaml` and `handoffs/hosted-live.md` are ready; the Render account is Parth's step.

Not authorized: posting, sending messages or submitting to organisers (only Parth or Alfonssette does that); purchases or credit top-ups; Black Forest Labs / FLUX image generation; publishing any real visitor's story, voice or handwriting; changing account, sharing or security settings.

## Read first

1. `handoffs/submission-checklist.md`: deliverables, owners and the plan to December 4.
2. `planning/11-decisions-and-questions.md`: decisions. D20–D32 describe the current table; D32 arrives with PR #34.
3. `handoffs/launch-plan.md`: running the table at the venue and what to do if the demo fails.
4. `planning/29-presentation-plan.md` and `presentation/README.md`: the deck.
5. `planning/23-kickoff-decisions-and-next-steps.md` and `planning/17-organizer-guide-review.md`: what the organisers asked for.

Older planning files (01–10, 18, 24, the master brief) describe the concept at their date. Where they disagree with D20 onwards, the decisions log wins.

## Current table

- A touchscreen lies flat as the tabletop. Two people sit at one corner, one on each adjacent edge (D25, D29). Each place setting keeps its size and position for the whole encounter; nothing scrolls.
- No placemat cards: each setting sits on the cloth, built round a large plate, white and green (D28, D32).
- Five questions (D24). Q1 and Q3 are spoken and not recorded. Q2 (a meal that reminds you of someone) and Q4 (the detail that stayed with you) are recorded. Q5 is naming on a physical paper card with a pen.
- After both meal memories, Claude composes one dish from the authored food library (D22), painted inside both plates (D25, D27). Q4 answers paint each plate's rim and drive a separate listening layer.
- After naming, earlier pairs' dishes appear on the open table and can be brought to the corner (D26; grid layout in PR #35).
- If both agree to save, the dish is saved as an image and a QR code opens it on a phone on the same Wi-Fi; image only, no words (D30).
- Out of scope: restaurant search, public audio, 3D, digital handwriting, automatic dish variants.

## Working in this repository

Each Claude session works in its own git worktree and branch, commits, pushes, and opens a pull request against `main`. Don't edit files another open pull request is changing without saying so. Status and hand-over notes go in `handoffs/`.

Run the app from `web/` with Node 22.14+ and npm (`npm run table`; `npm run check` before a pull request). Use the committed lockfile. Don't add a root toolchain or a second package manager.

## Working standards

Apply Parth's writing and design instructions: no-ai-slop, parth-design-taste and anti-vibecoded-design (paths in `handoffs/claude-continuation.md`). Direct, concrete prose. Don't invent evidence, quotations, timings, prices, consent or capabilities; mark what is measured, staged or planned. Use real Caveat font assets only after checking their source and licence. Keep readability, capture state, keyboard access and touch reach clear.

No provider key in browser code or `NEXT_PUBLIC_` variables. Never read or print `web/.env.local`. No organiser tokens, personal activation links, attendee lists, raw recordings or raw transcripts in Git. The repository is public: keep personal email addresses and private document links out of new files. Label fictional earlier-pair stories as samples; they are not visitor records. The organisers' intent to display projects does not authorise publishing visitor stories.
