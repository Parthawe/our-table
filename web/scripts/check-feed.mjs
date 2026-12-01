// Checks the earlier-dish feed on the corner table, offline, against a running dev server:
//   npm run table            (or any server serving /table-mode)
//   node scripts/check-feed.mjs [base-url]
// Plays the replay until the feed appears, then checks that wheel, trackpad and drag move the
// stream, and that the seat plates and the page never move. Uses no keys and makes no calls.
// Set CHROMIUM_PATH if playwright-core can't find a browser on its own.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const failures = [];
const expect = (ok, message) => { console.log(`${ok ? "ok  " : "FAIL"} ${message}`); if (!ok) failures.push(message); };

try {
  await page.clock.install();
  await page.goto(`${base}/table-mode?replay=1`);
  for (let i = 0; i < 400 && !(await page.locator(".earlier-feed .feed-dish").count()); i += 1) await page.clock.runFor(500);
  await page.clock.resume();
  await page.waitForTimeout(600);

  const snapshot = () => page.evaluate(() => {
    const box = (element) => { const b = element.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width)]; };
    return {
      seats: [...document.querySelectorAll(".seat-plate")].map(box),
      dish: box(document.querySelector(".feed-dish")),
      scrolled: window.scrollX + window.scrollY + document.scrollingElement.scrollTop,
    };
  });
  const start = await snapshot();
  expect(start.seats.length === 2, "two seat plates on the table");
  expect(start.seats.every((seat) => Math.abs(seat[2] - start.dish[2]) <= 1), `dishes match the seat plate size (${start.dish[2]}px)`);

  // A point on the open table, above and right of both settings.
  const open = { x: 1500, y: 160 };
  await page.mouse.move(open.x, open.y);
  await page.mouse.wheel(0, 500);
  await page.waitForTimeout(1000);
  const down = await snapshot();
  expect(down.dish[0] !== start.dish[0] || down.dish[1] !== start.dish[1], "scrolling down moves the stream");
  await page.mouse.wheel(0, -500);
  await page.waitForTimeout(1000);
  const up = await snapshot();
  expect(up.dish[0] === start.dish[0] && up.dish[1] === start.dish[1], "scrolling back up returns it");
  await page.mouse.wheel(500, 0);
  await page.waitForTimeout(1000);
  const sideways = await snapshot();
  expect(sideways.dish[0] !== up.dish[0], "a sideways trackpad swipe moves the stream");
  await page.mouse.wheel(-500, 0);
  await page.waitForTimeout(1000);

  await page.mouse.down();
  for (let i = 1; i <= 10; i += 1) { await page.mouse.move(open.x - i * 25, open.y + i * 15); await page.waitForTimeout(16); }
  await page.mouse.up();
  await page.waitForTimeout(1200);
  const dragged = await snapshot();
  expect(dragged.dish[0] < start.dish[0] && dragged.dish[1] > start.dish[1], "dragging towards the seats moves the stream with it");

  const end = await snapshot();
  expect(JSON.stringify(end.seats) === JSON.stringify(start.seats), "seat plates never moved");
  expect([start, down, up, sideways, dragged, end].every((state) => state.scrolled === 0), "the page never scrolled");
} finally {
  await browser.close();
}
if (failures.length) { console.error(`${failures.length} check(s) failed.`); process.exit(1); }
