// Plays the whole offline replay on the corner table and checks it, against a running server:
//   npm run dev -- --port 3200   (or npm run table)
//   node scripts/check-replay.mjs [base-url]
// Runs at 1920×1080 (the table) and 1280×800 (a laptop). At each size it checks that the replay
// reaches its end, that both seat plates stay in one position and the page never scrolls, that no
// words, buttons or QR code run off the screen or under the operator corner, that every shared step
// waits for a tap from each seat (D33), that earlier dishes appear only after the save choice (D34),
// and that the keepsake image is drawn from this pair's own dish, not from an earlier pair's dish. Uses no keys and makes no calls.
// Set CHROMIUM_PATH if playwright-core can't find a browser on its own.
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://127.0.0.1:3100";
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const failures = [];
const expect = (ok, message) => { console.log(`${ok ? "ok  " : "FAIL"} ${message}`); if (!ok) failures.push(message); };

// The shared steps the replay passes through, each needing a tap from both seats (D33).
const sharedSteps = ["Continue", "Begin", "We've both shared", "See our plate", "Name our plate", "We've named it", "We both agree", "Clear the table"];
const paths = (markup) => [...markup.matchAll(/\sd="([^"]+)"/g)].map((match) => match[1]);

async function replayAt(width, height) {
  console.log(`\n${width}×${height}`);
  const page = await browser.newPage({ viewport: { width, height } });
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
  try {
    await page.clock.install();
    await page.goto(`${base}/table-mode?replay=1`);
    const layout = () => page.evaluate(() => {
      const rect = (el) => el.getBoundingClientRect();
      const W = window.innerWidth, H = window.innerHeight;
      const visible = (el) => { const b = rect(el); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
      // Words, buttons and the QR code a person reads or touches: each must sit wholly on screen.
      const readable = [...document.querySelectorAll(".seat-words, .seat-words button, .seat-words textarea, .keep-code svg, .plate-inside button, .table-corner button")].filter(visible);
      const offScreen = readable.filter((el) => { const b = rect(el); return b.left < -1 || b.top < -1 || b.right > W + 1 || b.bottom > H + 1; })
        .map((el) => `${el.className || el.tagName} "${(el.textContent ?? "").trim().slice(0, 24)}"`);
      const wide = [...document.querySelectorAll(".seat-words")].filter((el) => el.scrollWidth > el.clientWidth + 1).length;
      // The operator corner never covers seat B's words.
      const corner = [...document.querySelectorAll(".table-corner > *")].filter(visible).map(rect);
      const seatB = [...document.querySelectorAll(".seat-b .seat-words :is(p, h1, h2, button, textarea, figure)")].filter(visible).map(rect);
      const overlaps = corner.some((a) => seatB.some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
      return {
        seats: [...document.querySelectorAll(".seat-plate")].map((el) => { const b = rect(el); return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)].join(","); }).join(" "),
        scroll: window.scrollX + window.scrollY + document.scrollingElement.scrollTop + document.scrollingElement.scrollLeft,
        overflow: document.scrollingElement.scrollHeight > H || document.scrollingElement.scrollWidth > W,
        offScreen, wide, overlaps,
        heading: document.querySelector("h1")?.textContent ?? "",
        finished: document.querySelector(".replay-label")?.textContent?.includes("finished") ?? false,
        captured: window.__serialized.length,
        // Each seat's buttons, in its plate and beside it.
        buttons: ["a", "b"].map((seat) => [...document.querySelectorAll(`.seat-${seat} button`)].map((button) => ({ text: button.textContent, disabled: button.disabled }))),
        savedShown: !!document.querySelector(".share-result"),
        // D34: earlier dishes only after the save choice.
        dishesDuringQuestion: !!document.querySelector(".share-panel") && document.querySelectorAll(".earlier-feed .feed-dish").length > 0,
      };
    });

    const first = await layout();
    const positions = new Set([first.seats]);
    const headings = [first.heading];
    const offScreen = new Set(), overlapsAt = new Set(), wideAt = new Set();
    let scrolled = false, overflowed = false, finished = false;
    let saved = null;
    const halfTapped = new Set();
    let lastButtons = [[], []];
    let savedBeforeBoth = false, dishesDuringQuestion = false;
    for (let i = 0; i < 700 && !finished; i += 1) {
      await page.clock.runFor(500);
      const now = await layout();
      positions.add(now.seats);
      if (now.heading && headings.at(-1) !== now.heading) headings.push(now.heading);
      scrolled ||= now.scroll !== 0;
      overflowed ||= now.overflow;
      now.offScreen.forEach((item) => offScreen.add(`${now.heading}: ${item}`));
      if (now.overlaps) overlapsAt.add(now.heading);
      if (now.wide) wideAt.add(now.heading);
      dishesDuringQuestion ||= now.dishesDuringQuestion;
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
    expect(positions.size === 1, `seat plates stay in one position (${[...positions].join(" | ")})`);
    expect(!scrolled && !overflowed, "the page never scrolls or overflows the screen");
    expect(!offScreen.size, `no words, buttons or QR code run off the screen${offScreen.size ? `: ${[...offScreen].slice(0, 6).join("; ")}` : ""}`);
    expect(!wideAt.size, `no band is wider than its space${wideAt.size ? `: ${[...wideAt].join(", ")}` : ""}`);
    expect(!overlapsAt.size, `the operator corner never covers seat B's words${overlapsAt.size ? `: ${[...overlapsAt].join(", ")}` : ""}`);

    console.log(`     waited for the right seat on: ${[...halfTapped].join(", ")}`);
    expect(sharedSteps.every((label) => halfTapped.has(label)), "every shared step waits for a tap from each seat");
    expect(!savedBeforeBoth, "nothing is saved after only one seat agrees");
    expect(!dishesDuringQuestion, "no earlier dish shows while the save question is open");
    expect(lastButtons.every((seat) => seat.some((button) => button.text === "Watch again")), "after both clear the table, each plate offers Watch again");

    expect(!!saved, "saving draws a keepsake image");
    if (saved) {
      const captured = paths(saved.captured);
      expect(saved.pngs > 0, "the keepsake is rasterised to a PNG");
      expect(saved.source === "none", "the keepsake source plate is never shown");
      expect(/class="[^"]*live-plate/.test(saved.captured) && !/plate-art/.test(saved.captured), "the keepsake is the plain dish, without the seat's rim ornaments");
      expect(saved.own.length > 0 && saved.own.every((d) => captured.includes(d)), "the keepsake holds every shape of this pair's dish");
      const ownSet = new Set(saved.own);
      expect(captured.every((d) => ownSet.has(d) || !saved.earlier.flat().includes(d)), "the keepsake holds no shape from an earlier pair's dish");
      expect(saved.earlier.length > 0, `earlier dishes are on the table once the plate is saved (${saved.earlier.length})`);
    }
  } finally {
    await page.close();
  }
}

try {
  await replayAt(1920, 1080);
  await replayAt(1280, 800);
} finally {
  await browser.close();
}
if (failures.length) { console.error(`${failures.length} check(s) failed.`); process.exit(1); }
