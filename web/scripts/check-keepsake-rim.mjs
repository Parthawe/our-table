// Offline browser regression. Run after npm run build. Every live API response is fictional;
// external requests are blocked, provider keys are cleared, and no plate store is used.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { replayComposition, replayStory, replayTexts } from "../src/lib/replay.ts";

for (const name of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  assert.equal(existsSync(name), false, "Run this test in a checkout without environment files.");
}
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  env: { ...process.env, ANTHROPIC_API_KEY: "", DEEPGRAM_API_KEY: "", MOMA_API_TOKEN: "", OUR_TABLE_PUBLIC_DEMO: "0", OUR_TABLE_HOSTED: "0", OUR_TABLE_PASSCODE: "", OUR_TABLE_BROWSER_SPEECH: "0", NEXT_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "ignore", "pipe"],
});
let serverErrors = "";
server.stderr.on("data", (chunk) => { serverErrors += chunk; });
let browser;
try {
  let available = false;
  for (let i = 0; i < 100; i += 1) {
    if (server.exitCode !== null) throw new Error(serverErrors || "The local test server stopped.");
    available = await fetch(origin).then((response) => response.ok).catch(() => false);
    if (available) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(available, true, "the isolated build starts");
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  for (const width of [390, 760, 1920]) {
    const context = await browser.newContext({ viewport: { width, height: width > 760 ? 1080 : 844 }, serviceWorkers: "block" });
    const blocked = [];
    const requests = [];
    let keepAttempts = 0;
    let exportedPng;
    let failFirstKeep;
    const heldKeep = new Promise((resolve) => { failFirstKeep = resolve; });
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) { blocked.push(url.origin); await route.abort(); return; }
      if (!url.pathname.startsWith("/api/")) { await route.continue(); return; }
      requests.push(url.pathname);
      const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
      if (url.pathname === "/api/live/status") return json({ claude: true, moma: false, hosted: false, model: "offline-test", budget: { limit: 0, spent: 0, reserved: 0, remaining: 0 }, speech: { configured: false, browser: false, budget: { limit: 0, spent: 0, reserved: 0, remaining: 0, rate_per_minute: 0 } } });
      if (url.pathname === "/api/live/compose") return json(replayComposition);
      if (url.pathname === "/api/live/story") return json(replayStory);
      if (url.pathname === "/api/live/plates") {
        if (route.request().method() === "GET") return json({ plates: [] });
        return json({ plate: { ...route.request().postDataJSON().plate, id: "plate-00000000-0000-0000-0000-000000000000", saved_at: "2026-12-01T12:00:00.000Z", consent: "both_seats_agreed_on_screen" } });
      }
      if (url.pathname === "/api/live/plates/keep") {
        keepAttempts += 1;
        exportedPng = route.request().postDataJSON().png;
        if (keepAttempts === 1) { await heldKeep; return json({ error: "Fictional keepsake failure." }, 503); }
        return json({ url: `${origin}/k/${"a".repeat(32)}`, qr: { size: 21, d: "M0 0h1v1h-1z" } });
      }
      blocked.push(url.pathname);
      await route.abort();
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(5000);
      await page.goto(`${origin}/table-mode`);
      const shared = async (label) => {
        if (width > 760) {
          await page.locator(".seat-a").getByRole("button", { name: label, exact: true }).click();
          await page.locator(".seat-b").getByRole("button", { name: label, exact: true }).click();
        } else {
          await page.getByRole("button", { name: `${label} · left seat`, exact: true }).click();
          await page.getByRole("button", { name: `${label} · right seat`, exact: true }).click();
        }
      };
      await shared("Continue");
      await shared("Begin");
      for (const key of ["meal_a", "meal_b", "listening_a", "listening_b"]) {
        await page.getByRole("textbox").fill(replayTexts[key]);
        await page.getByRole("button", { name: "Done", exact: true }).click();
        if (key === "meal_b") await shared("We've both shared");
      }
      await shared("See our plate");
      await shared("Name our plate");
      await shared("We've named it");
      assert.equal(await page.locator(".keep-code").count(), 0, "no code exists before consent");
      await shared("We both agree");
      const keepsake = width > 760 ? page.locator(".seat-b") : page.locator(".stacked-shared");
      await keepsake.getByText("Making your code…", { exact: true }).waitFor({ state: "visible" });
      failFirstKeep();
      await keepsake.getByRole("alert").filter({ hasText: "Fictional keepsake failure." }).waitFor({ state: "visible" });
      await keepsake.getByRole("button", { name: "Try again", exact: true }).click();
      await keepsake.getByRole("img", { name: "QR code to keep your dish on your phone", exact: true }).waitFor({ state: "visible" });
      await keepsake.getByText("Scan to keep your dish", { exact: true }).waitFor({ state: "visible" });
      const sourceRim = await page.locator(".keepsake-source image").getAttribute("href");
      assert.equal(sourceRim, "/rims/met-5962.jpg", "the shared export uses the right seat's selected museum border");
      const comparison = await page.evaluate(async ({ png, rimUrl }) => {
        const load = async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; };
        const [exported, rim] = await Promise.all([load(`data:image/png;base64,${png}`), load(rimUrl)]);
        const make = () => { const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1024; return canvas.getContext("2d"); };
        const actual = make(), reference = make();
        actual.drawImage(exported, 0, 0, 1024, 1024);
        reference.drawImage(rim, 4 / 196 * 1024, 4 / 196 * 1024, 188 / 196 * 1024, 188 / 196 * 1024);
        let colored = 0, matching = 0;
        for (let i = 0; i < 48; i += 1) {
          const angle = i / 48 * Math.PI * 2;
          const x = Math.round(512 + Math.cos(angle) * 88 / 196 * 1024);
          const y = Math.round(512 + Math.sin(angle) * 88 / 196 * 1024);
          const a = actual.getImageData(x, y, 1, 1).data, b = reference.getImageData(x, y, 1, 1).data;
          if (Math.abs(b[0] - 251) + Math.abs(b[1] - 248) + Math.abs(b[2] - 241) < 90) continue;
          colored += 1;
          if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 75) matching += 1;
        }
        return { colored, matching };
      }, { png: exportedPng, rimUrl: sourceRim });
      assert.ok(comparison.colored >= 8, "the chosen border has measurable colored samples");
      assert.ok(comparison.matching / comparison.colored > 0.7, JSON.stringify(comparison));
      assert.equal(keepAttempts, 2);
      assert.equal(requests.filter((name) => name === "/api/live/compose").length, 1, "QR retry never regenerates the dish");
      assert.deepEqual(blocked, []);
      console.log(`PASS ${width}px: typed encounter, consent, keepsake loading, failure, retry and QR; all APIs mocked.`);
    } finally { failFirstKeep(); await context.close(); }
  }
} finally {
  await browser?.close();
  const stopped = once(server, "exit");
  server.kill("SIGTERM");
  if (server.exitCode === null) await stopped;
}
