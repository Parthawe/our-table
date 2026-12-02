# Backup run

> December 1 update: the current theater backup is the six-page `our-table-three-minute.pdf`, matching the self-contained browser deck. See `README.md`. The older video/replay instructions below are historical and are not the current presentation package.

If the live table fails during the demo, show a replay of one test encounter instead. There are two ways, in order of preference.

## 1. Run the replay on the table

Open `/table-mode?replay=1` on the table computer (with `npm run table`: `http://127.0.0.1:3100/table-mode?replay=1`). It plays one complete encounter in corner seating and needs no keys or network:

warm-up → notice → meal A → meal B → good news → listening A → listening B → reveal (the dish painted inside both plates, with one food note opened) → naming → both agree to leave the plate → earlier dishes in their lines, with two brought to the corner.

It takes about 1 minute 40 seconds. A quiet label at the top reads "Replay of a test encounter", and adds "· finished" at the end. Press Escape or tap **Next pair** to leave the replay and return to the live table.

The memories are the fish/Maggi test memories from the repo. The dish and the earlier dishes are drawn with the table's food forms from authored placements, not by Claude. Nothing is sent to Claude, MoMA or a speech service, and nothing is written to `web/.data/`.

## 2. Play the recorded video

The recording is `output/backup-run/our-table-replay.webm` (1920 × 1080, about 10 MB, not in Git).

To play it fullscreen on the table: drag the file into a Chrome window, then press F11 on Windows, or on a Mac choose View → Enter Full Screen and use the video's fullscreen button. VLC also plays it (View → Fullscreen). QuickTime does not open WebM.

## Re-recording

From `web/`, with Node 22 on the path:

```bash
PATH=/usr/local/bin:$PATH npm run record:backup
```

This builds the app, starts it on port 3197, records the replay in headless Chromium at 1920 × 1080, and overwrites the file above. It fails if the page makes any `/api/` request. It needs Playwright's Chromium in `~/Library/Caches/ms-playwright` (`npx playwright-core install chromium` fetches it once). Set `BACKUP_STILLS=<folder>` to also save a screenshot every 4 seconds for checking.
