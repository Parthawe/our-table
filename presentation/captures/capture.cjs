// Recapture the deck's screenshots of /table-mode in corner seating (the default), 1920 x 1080 CSS pixels.
// Full frames are saved at 1920 x 1080; the c0* close-ups of single dishes at twice that density.
//
// Every /api/live/* request is answered in the browser from fixtures.json (see make-fixtures.mts),
// so no request reaches Claude, MoMA or the plate store, and no key is needed. Run the app from a
// checkout with no web/.env.local, so nothing could be spent even if a request slipped through.
//
// Usage, from the repo root, with the app running (npm run dev -- --port 3217 in web/):
//   npm i --prefix <scratch-dir> playwright-core
//   node --experimental-strip-types presentation/captures/make-fixtures.mts
//   NODE_PATH=<scratch-dir>/node_modules BASE=http://127.0.0.1:3217 node presentation/captures/capture.cjs

const { chromium } = require("playwright-core");
const path = require("path");
const fixtures = require("./fixtures.json");

const BASE = process.env.BASE || "http://127.0.0.1:3217";
const OUT = __dirname;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
// Measured on 1 December with Claude Haiku 5.5: plate about 3 s, listening layer about 5 s.
const PLATE_MS = 3000, STORY_MS = 5000;

// Our own two memories, as typed for the 30 November run.
const TURNS = {
  meal_a: "My dad's fried fish with coconut and tomato sauce. He went into business, but he always wanted to be a chef. He kept experimenting in the kitchen and cooking for us.",
  meal_b: "My mom's vegetable Maggi. Some people would never put vegetables in Maggi, but she always did. It was her way of making sure I ate well.",
  listening_a: "What stayed with me is how his mom's care is still with him. Putting vegetables in the Maggi was her way of looking after him.",
  listening_b: "What stayed with me is that her dad kept his wish to cook alive. He chose business, but he still cooked for his family.",
};

const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, colorScheme: "light" });
  const page = await context.newPage();

  let saved = null;
  const seen = [];
  await page.route("**/api/live/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    seen.push(`${request.method()} ${url.pathname}`);
    if (url.pathname.endsWith("/status")) return json(route, fixtures.status);
    if (url.pathname.endsWith("/compose")) { await wait(PLATE_MS); return json(route, fixtures.composition); }
    if (url.pathname.endsWith("/story")) { await wait(STORY_MS); return json(route, fixtures.story); }
    if (url.pathname.endsWith("/plates")) {
      if (request.method() === "POST") {
        const body = request.postDataJSON();
        saved = { ...body.plate, id: "plate-our-pair", saved_at: "2026-12-04T15:20:00.000Z", consent: "both_seats_agreed_on_screen" };
        return json(route, { plate: saved }, 201);
      }
      return json(route, { plates: saved ? [saved, ...fixtures.plates] : fixtures.plates });
    }
    return json(route, { error: "Not mocked in the deck capture." }, 404);
  });

  // The Next.js dev badge is not part of the app. The status line's allowance figures come from the
  // fixture, not a real ledger, so that sentence is hidden; "Microphone off · typed mode" stays.
  const shot = async (name) => {
    await page.addStyleTag({ content: "nextjs-portal{display:none!important} .encounter-status p > span{display:none!important}" });
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, `${name}.png`), scale: "css" });
    console.log("saved", name);
  };
  const click = (name) => page.getByRole("button", { name, exact: true }).first().click();
  const type = async (turn) => {
    await page.locator("textarea").fill(TURNS[turn]);
    await click("Done");
  };

  await page.goto(`${BASE}/table-mode`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
  await shot("t01-warmup");

  await click("Continue");
  await click("Begin");
  await page.locator("textarea").fill(TURNS.meal_a);
  await shot("t02-meal-turn");
  await click("Done");
  await type("meal_b");
  await shot("t03-good-news");
  await click("We've both shared");
  await page.locator("textarea").fill(TURNS.listening_a);
  await shot("t04-listening-turn");
  await click("Done");
  await type("listening_b");
  await page.getByRole("button", { name: "See our plate" }).first().waitFor({ timeout: 30000 });
  await shot("t05-rims-painted");

  await click("See our plate");
  await shot("t06-dish-in-both-plates");
  // Close-up at twice the pixel density, for the slides that show the painted food large.
  await page.locator(".seat-b .seat-dish svg").first().screenshot({ path: path.join(OUT, "c01-our-dish.png") });
  console.log("saved c01-our-dish");
  await page.getByRole("button", { name: "Hide listening layer" }).first().click();
  await shot("t07-layer-hidden");
  await page.getByRole("button", { name: "Show listening layer" }).first().click();

  await click("Name our plate");
  await shot("t08-naming");
  await click("We've named our plate");
  await page.locator(".tray-dish").first().waitFor({ timeout: 10000 });
  await click("Both of us agree");
  await page.getByText("Saved. Later pairs").first().waitFor({ timeout: 10000 });
  await page.waitForTimeout(1200);
  await shot("t09-finished-table");

  const dishes = page.locator(".tray-dish");
  await dishes.nth(0).click();
  await dishes.nth(3).click();
  await page.waitForTimeout(1200);
  await shot("t10-earlier-dishes-brought-over");

  // Four earlier dishes brought over, each saved large (only for the close-ups; not a slide frame).
  await page.getByRole("button", { name: "Send them all back" }).click();
  await page.waitForTimeout(800);
  for (const index of [0, 1, 2, 7]) await dishes.nth(index).click();
  await page.waitForTimeout(1200);
  const chosen = page.locator(".tray-dish.chosen .live-plate");
  for (let i = 0; i < 4; i += 1) {
    await chosen.nth(i).screenshot({ path: path.join(OUT, `c0${i + 2}-earlier-dish.png`) });
    console.log(`saved c0${i + 2}-earlier-dish`);
  }

  console.log("requests answered from fixtures:", [...new Set(seen)].join(", "));
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
