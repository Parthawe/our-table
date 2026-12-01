// Records the offline demo replay (/table-mode?replay=1) as a 1920 × 1080 WebM for the backup run.
// Run from web/ after a production build: `npm run record:backup` does both.
//
// It starts `next start` on a spare port, opens the replay in headless Chromium at the table's own
// resolution (ViewSonic TD2465, 1920 × 1080, corner seating), waits for the replay to finish, and
// saves output/backup-run/our-table-replay.webm. It fails if the page asks anything of /api/live/.

import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.resolve(web, "..", "output", "backup-run");
const outFile = path.join(outDir, "our-table-replay.webm");
const stillsDir = process.env.BACKUP_STILLS ? path.resolve(process.env.BACKUP_STILLS) : null;
const port = Number(process.env.BACKUP_PORT ?? 3197);
const size = { width: 1920, height: 1080 };

const server = spawn("npx", ["next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  cwd: web, env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "inherit"],
});
const stop = () => { if (server.exitCode === null) server.kill("SIGTERM"); };
process.on("exit", stop);

async function waitForServer() {
  for (let i = 0; i < 120; i += 1) {
    try { if ((await fetch(`http://127.0.0.1:${port}/table-mode?replay=1`)).ok) return; } catch { /* not up yet */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("next start didn't answer within a minute. Run `npm run build` first.");
}

const videoDir = mkdtempSync(path.join(tmpdir(), "our-table-video-"));
let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, recordVideo: { dir: videoDir, size } });
  const page = await context.newPage();
  const liveCalls = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/")) liveCalls.push(request.url()); });

  await page.goto(`http://127.0.0.1:${port}/table-mode?replay=1&seating=corner`, { waitUntil: "networkidle" });
  if (stillsDir) {
    mkdirSync(stillsDir, { recursive: true });
    let n = 0;
    const timer = setInterval(() => { page.screenshot({ path: path.join(stillsDir, `still-${String(n++).padStart(3, "0")}.png`) }).catch(() => undefined); }, 4000);
    page.once("close", () => clearInterval(timer));
  }
  await page.locator(".replay-label", { hasText: "finished" }).waitFor({ timeout: 240_000 });
  await page.waitForTimeout(2500);
  const video = page.video();
  await context.close();
  if (liveCalls.length) throw new Error(`The replay made server requests: ${liveCalls.join(", ")}`);

  mkdirSync(outDir, { recursive: true });
  rmSync(outFile, { force: true });
  renameSync(await video.path(), outFile);
  console.log(`Saved ${path.relative(process.cwd(), outFile)} (${(statSync(outFile).size / 1e6).toFixed(1)} MB, ${size.width} × ${size.height}).`);
} finally {
  await browser?.close();
  stop();
  rmSync(videoDir, { recursive: true, force: true });
}
