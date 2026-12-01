# Our Table

Parth and Alfonssette's project for the MoMA × Anthropic Creative Sprint, responding to the prompt *Create Connections*.

Two strangers sit at the corner of a touchscreen lying flat as a tabletop, one on each edge. They take turns telling each other a meal that reminds them of someone, and then the one detail from the other's story that stayed with them. Claude listens to both meal memories and paints one shared dish inside both people's plates. The pair names the dish together, by hand, on a paper card. If both agree to save it, a QR code lets each of them keep the painted dish on their phone, and later pairs can bring it across the table.

Public replay of a test encounter: https://parthawe.github.io/our-table/ (the corner table plays at `/replay/`). It uses authored test memories, sends nothing anywhere and saves nothing.

## The five questions

1. What did you eat today, and where were you? Spoken, not recorded.
2. A meal that reminds you of someone. Recorded.
3. Something good that happened recently. Spoken, not recorded; the dish is painted meanwhile.
4. One detail from your partner's story that stayed with you, and why. Recorded.
5. Name the dish together on a paper card.

Claude Haiku 5.5 composes the dish from an authored library of 17 painted food forms, keeping each person's foods in their own words. In test runs on authored memories the dish took about 3 to 5 seconds and the listening layer about 5. No real strangers have used it yet.

## Run the table

You need Node 22.14 or newer and npm.

```bash
cd web
npm ci
npm run table
```

Then open http://127.0.0.1:3100/table-mode in Chrome, full screen. `npm run table` also listens on the local network so a phone on the same Wi-Fi can open the keepsake QR code; the table's API answers only the computer it runs on.

Without any keys, open http://127.0.0.1:3100/table-mode?replay=1 to play a test encounter offline (about 1 minute 40 seconds).

For live encounters, copy `web/.env.example` to `web/.env.local` and fill in your own keys there. Keys are read only on the server and never sent to the browser. Claude calls are capped by a spending ledger in `web/.data/` (git-ignored). Speech uses Chrome's built-in recognition unless a Deepgram key is set.

`npm run check` in `web/` runs lint, type checks, tests and a production build.

## Where things are

| Path | What it is |
| --- | --- |
| `web/` | The Next.js app: the table at `/table-mode`, keepsake pages at `/k/<code>`, `/operator` for the team |
| `presentation/` | The final deck, its source and the backup-run instructions |
| `planning/` | Concept, decisions (`11-decisions-and-questions.md`), presentation and test plans |
| `handoffs/` | Status files. Start with `submission-checklist.md` |
| `contracts/`, `design/` | Early data contracts and interface specifications |
| `output/our-table-storyboard/` | Early concept storyboards; the table has changed since |

Older planning documents describe the project at their date. Decisions D20 onwards in `planning/11-decisions-and-questions.md` describe the current table.

## Working on it

Read `AGENTS.md` before changing anything. Never commit keys or `.env.local`.
