// Plays the whole offline replay on the corner table and checks it, against a running server:
//   npm run dev -- --port 3200   (or npm run table)
//   node scripts/check-replay.mjs [base-url]
// Checks that the replay reaches its end at 1920×1080, that both seat plates stay in one position
// and the page never scrolls, that every shared step waits for a tap from each seat (D33), and that
// the keepsake image is drawn from this pair's own dish, not from an earlier pair's dish in the feed. Uses no keys and makes no calls.
// Set CHROMIUM_PATH if playwright-core can't find a browser on its own.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const failures = [];
const expect = (ok, message) => { console.log(`${ok ? "ok  " : "FAIL"} ${message}`); if (!ok) failures.push(message); };

// Record every SVG the page serializes (the keepsake rasteriser is the only caller) and every PNG it makes.
await page.addInitScript(() => {
  window.__serialized = [];
  window.__pngs = [];
  const serialize = XMLSerializer.prototype.serializeToString;
  XMLSerializer.prototype.serializeToString = function (node) {
    const text = serialize.call(this, node);
    if (node instanceof SVGSVGElement) window.__serialized.push(text);
    return text;
  };
  const toDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    const url = toDataURL.apply(this, args);
    window.__pngs.push(url.length);
    return url;
  };
});

// The shared steps the replay passes through, each needing a tap from both seats (D33).
const sharedSteps = ["Continue", "Begin", "We've both shared", "See our plate", "Name our plate", "We've named it", "We both agree", "Finish"];
const paths = (markup) => [...markup.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);

try {
  await page.clock.install();
  await page.goto(`${base}/table-mode?replay=1`);
  const layout = () => page.evaluate(() => ({
    seats: [...document.querySelectorAll(".seat-plate")].map((el) => { const b = el.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)].join(","); }).join(" "),
    scroll: window.scrollX + window.scrollY + document.scrollingElement.scrollTop + document.scrollingElement.scrollLeft,
    overflow: document.scrollingElement.scrollHeight > window.innerHeight || document.scrollingElement.scrollWidth > window.innerWidth,
    heading: document.querySelector("h1")?.textContent ?? "",
    finished: document.querySelector(".replay-label")?.textContent?.includes("finished") ?? false,
    captured: window.__serialized.length,
    // Each seat's buttons, in its plate and beside it.
    buttons: ["a", "b"].map((seat) => [...document.querySelectorAll(`.seat-${seat} button`)].map((button) => ({ text: button.textContent, disabled: button.disabled }))),
    savedShown: !!document.querySelector(".share-result"),
  }));

  const first = await layout();
  const positions = new Set([first.seats]);
  const headings = [first.heading];
  let scrolled = false, overflowed = false, finished = false;
  let saved = null;
  const halfTapped = new Set();
  let lastButtons = [[], []];
  let savedBeforeBoth = false;
  for (let i = 0; i < 600 && !finished; i += 1) {
    await page.clock.runFor(500);
    const now = await layout();
    positions.add(now.seats);
    if (now.heading && headings.at(-1) !== now.heading) headings.push(now.heading);
    scrolled ||= now.scroll !== 0;
    overflowed ||= now.overflow;
    finished = now.finished;
    // One seat has tapped and waits; the other seat's button is unchanged and still live.
    const [a, b] = now.buttons;
    const waitingA = a.some((button) => button.text.includes("waiting for them") && button.disabled);
    const liveB = b.filter((button) => sharedSteps.includes(button.text) && !button.disabled);
    if (waitingA && liveB.length) {
      liveB.forEach((button) => halfTapped.add(button.text));
      savedBeforeBoth ||= now.savedShown && liveB.some((button) => button.text === "We both agree");
    }
    lastButtons = now.buttons;
    // Right after the keepsake is drawn, note this pair's dish (seat B) and the earlier dishes on screen.
    if (!saved && now.captured) {
      await page.clock.runFor(200);
      saved = await page.evaluate(() => ({
        captured: window.__serialized.at(-1),
        pngs: window.__pngs.length,
        own: [...document.querySelectorAll(".seat-b .setting-food path")].map((p) => p.getAttribute("d")),
        earlier: [...document.querySelectorAll(".earlier-feed .feed-dish svg")].map((svg) => [...svg.querySelectorAll("path")].map((p) => p.getAttribute("d"))),
        source: document.querySelector(".keepsake-source") ? getComputedStyle(document.querySelector(".keepsake-source")).display : null,
      }));
    }
  }

  console.log(`     headings: ${headings.join(" → ")}`);
  expect(finished, "the replay reaches its end");
  expect(first.seats.split(" ").length === 2, "two seat plates on the table");
  expect(positions.size === 1, `seat plates stay in one position (${positions.size} position(s) seen)`);
  expect(!scrolled && !overflowed, "the page never scrolls or overflows the screen");

  console.log(`     waited for the right seat on: ${[...halfTapped].join(", ")}`);
  expect(sharedSteps.every((label) => halfTapped.has(label)), "every shared step waits for a tap from each seat");
  expect(!savedBeforeBoth, "nothing is saved after only one seat agrees");
  expect(lastButtons.every((seat) => seat.some((button) => button.text === "Clear the table")), "after both Finish, each seat has Clear the table");

  expect(!!saved, "saving draws a keepsake image");
  if (saved) {
    const captured = paths(saved.captured);
    expect(saved.pngs > 0, "the keepsake is rasterised to a PNG");
    expect(saved.source === "none", "the keepsake source plate is never shown");
    expect(/class="[^"]*live-plate/.test(saved.captured) && !/plate-art/.test(saved.captured), "the keepsake is the plain dish, without the seat's rim ornaments");
    expect(saved.own.length > 0 && saved.own.every((d) => captured.includes(d)), "the keepsake holds every shape of this pair's dish");
    const ownSet = new Set(saved.own);
    expect(captured.every((d) => ownSet.has(d) || !saved.earlier.flat().includes(d)), "the keepsake holds no shape from an earlier pair's dish");
    expect(saved.earlier.length > 0, `earlier dishes were on screen when it was drawn (${saved.earlier.length})`);
  }
} finally {
  await browser.close();
}
if (failures.length) { console.error(`${failures.length} check(s) failed.`); process.exit(1); }
