// Checks the earlier-dish feed on the corner table, offline, against a running dev server:
//   npm run table            (or any server serving /table-mode)
//   node scripts/check-feed.mjs [base-url]
// Plays the replay until the feed appears, at 1920×1080 and 1280×800, then checks that the newest
// dishes show whole at rest, that no visible dish lies under a seat's words, that wheel, trackpad and
// drag move the stream, and that the seat plates and the page never move. Uses no keys, makes no calls.
// Set CHROMIUM_PATH if playwright-core can't find a browser on its own.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const sizes = [{ width: 1920, height: 1080 }, { width: 1280, height: 800 }];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const failures = [];
const expect = (ok, message) => { console.log(`${ok ? "ok  " : "FAIL"} ${message}`); if (!ok) failures.push(message); };

// Reads the dishes, the seat plates, the fade lines and the seats' words in one pass.
const snapshot = (page) => page.evaluate(() => {
  const box = (element) => { const b = element.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
  const feed = document.querySelector(".earlier-feed");
  const line = (name) => parseFloat(feed.style.getPropertyValue(name));
  const dishes = [...document.querySelectorAll(".feed-dish")].map((dish, index) => {
    const b = box(dish);
    const hit = document.elementFromPoint(b.x + b.w / 2, b.y + b.h / 2);
    return { ...b, index, onTop: hit?.closest(".feed-dish") === dish, hidden: dish.style.visibility === "hidden" };
  });
  return {
    w: innerWidth, h: innerHeight, dishes,
    seats: [...document.querySelectorAll(".seat-plate")].map(box),
    words: [...document.querySelectorAll(".seat-words")].map(box).filter((b) => b.w > 0 && b.h > 0),
    leftSolid: line("--feed-left-solid"), left: line("--feed-left"), solid: line("--feed-solid"), gone: line("--feed-gone"),
    scrolled: window.scrollX + window.scrollY + document.scrollingElement.scrollTop,
  };
});
const whole = (dish, s) => dish.x >= s.leftSolid - 1 && dish.x + dish.w <= s.w + 1 && dish.y >= -1 && dish.y + dish.h <= s.solid + 1;
// The part of a dish that isn't cut by the screen or fully faded.
const showing = (dish, s) => ({
  x0: Math.max(dish.x, s.left, 0), x1: Math.min(dish.x + dish.w, s.w),
  y0: Math.max(dish.y, 0), y1: Math.min(dish.y + dish.h, s.gone, s.h),
});
const overlaps = (a, b) => a.x0 < b.x + b.w && a.x1 > b.x && a.y0 < b.y + b.h && a.y1 > b.y && a.x1 > a.x0 && a.y1 > a.y0;
const at = (dish) => `(${Math.round(dish.x)}, ${Math.round(dish.y)})`;

try {
  for (const viewport of sizes) {
    const name = `${viewport.width}×${viewport.height}`;
    const page = await browser.newPage({ viewport });
    // Note how the feed looks at the moment it starts to fade in, before any test input.
    await page.addInitScript(() => {
      new MutationObserver((changes) => {
        for (const change of changes) {
          const feed = change.target;
          if (change.attributeName !== "data-ready" || window.__feedReady || !feed.hasAttribute("data-ready")) continue;
          const dish = feed.querySelector(".feed-dish")?.getBoundingClientRect();
          window.__feedReady = { opacity: getComputedStyle(feed).opacity, dish: dish && [Math.round(dish.x), Math.round(dish.y)] };
        }
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-ready"] });
    });
    await page.clock.install();
    await page.goto(`${base}/table-mode?replay=1`);
    for (let i = 0; i < 400 && !(await page.locator(".earlier-feed .feed-dish").count()); i += 1) await page.clock.runFor(500);
    await page.clock.resume();
    await page.waitForTimeout(600);

    const start = await snapshot(page);
    const [first, second] = start.dishes;
    await page.waitForFunction(() => getComputedStyle(document.querySelector(".earlier-feed")).opacity === "1", null, { timeout: 3000 }).catch(() => {});
    const fade = await page.evaluate(() => ({ ready: window.__feedReady, now: getComputedStyle(document.querySelector(".earlier-feed")).opacity }));
    expect(!!fade.ready && Number(fade.ready.opacity) < 0.05, `${name}: the feed starts transparent (${fade.ready?.opacity})`);
    expect(fade.now === "1", `${name}: the feed has faded in (opacity ${fade.now})`);
    expect(!!fade.ready?.dish && fade.ready.dish[0] === Math.round(first.x) && fade.ready.dish[1] === Math.round(first.y),
      `${name}: the newest dish is already in place when the fade starts`);
    expect(start.seats.length === 2, `${name}: two seat plates on the table`);
    expect(start.seats.every((seat) => Math.abs(seat.w - first.w) <= 1), `${name}: dishes match the seat plate size (${Math.round(first.w)}px)`);
    expect(whole(first, start) && first.onTop, `${name}: the newest dish shows whole at rest ${at(first)}`);
    // At the installation size two places show a whole plate; a smaller screen may have room for one.
    if (viewport.width >= 1600) expect(!!second && whole(second, start) && second.onTop, `${name}: the second newest dish shows whole at rest ${second ? at(second) : ""}`);
    else console.log(`skip ${name}: second newest dish at ${second ? at(second) : "none"}; one whole place fits at this size`);
    const underWords = (s) => s.dishes.filter((dish) => !dish.hidden && s.words.some((words) => overlaps(showing(dish, s), words)));
    expect(!underWords(start).length, `${name}: no visible dish lies under a seat's words at rest`);

    // A point on the open table, above and right of both settings.
    const open = { x: Math.round(viewport.width * 0.78), y: Math.round(viewport.height * 0.15) };
    await page.mouse.move(open.x, open.y);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(1000);
    const down = await snapshot(page);
    expect(down.dishes[0].x !== first.x || down.dishes[0].y !== first.y, `${name}: scrolling down moves the stream`);
    expect(!underWords(down).length, `${name}: no visible dish lies under a seat's words after scrolling`);
    await page.mouse.wheel(0, -500);
    await page.waitForTimeout(1000);
    const up = await snapshot(page);
    expect(Math.round(up.dishes[0].x) === Math.round(first.x) && Math.round(up.dishes[0].y) === Math.round(first.y), `${name}: scrolling back up returns it`);
    await page.mouse.wheel(500, 0);
    await page.waitForTimeout(1000);
    const sideways = await snapshot(page);
    expect(sideways.dishes[0].x !== up.dishes[0].x, `${name}: a sideways trackpad swipe moves the stream`);
    await page.mouse.wheel(-500, 0);
    await page.waitForTimeout(1000);

    await page.mouse.down();
    for (let i = 1; i <= 10; i += 1) { await page.mouse.move(open.x - i * 25, open.y + i * 15); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(1200);
    const dragged = await snapshot(page);
    expect(dragged.dishes[0].x < first.x && dragged.dishes[0].y > first.y, `${name}: dragging towards the seats moves the stream with it`);

    const end = await snapshot(page);
    expect(JSON.stringify(end.seats) === JSON.stringify(start.seats), `${name}: seat plates never moved`);
    expect([start, down, up, sideways, dragged, end].every((state) => state.scrolled === 0), `${name}: the page never scrolled`);
    await page.close();
  }
} finally {
  await browser.close();
}
if (failures.length) { console.error(`${failures.length} check(s) failed.`); process.exit(1); }
