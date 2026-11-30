// Recapture the deck's screenshots from a running Our Table server.
//
// One run is ONE real typed encounter: two Claude Haiku calls for the plate and
// listening layer, plus one for the MoMA shelf when a Claude key is loaded.
// The 30 Nov 2026 run cost about one cent; the server's ledger caps spending.
//
// Usage (from the repo root, with the app already running):
//   npm i --prefix /some/scratch/dir playwright-core
//   NODE_PATH=/some/scratch/dir/node_modules BASE=http://127.0.0.1:3100 node presentation/captures/capture.cjs
//
// It drives /table-mode in Google Chrome at 1920x1080, chooses "Keep it just for us"
// (so nothing new is saved to web/.data/plates.json), and writes PNGs next to this file.

const { chromium } = require("playwright-core");
const path = require("path");

const BASE = process.env.BASE || "http://127.0.0.1:3100";
const OUT = __dirname;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// Fish/Maggi typed stories, written by the team for this capture from our own two memories.
const TURNS = {
  meal_a: "My dad's fried fish with coconut and tomato sauce. He went into business, but he always wanted to be a chef. He kept experimenting in the kitchen and cooking for us.",
  meal_b: "My mom's vegetable Maggi. Some people would never put vegetables in Maggi, but she always did. It was her way of making sure I ate well.",
  listening_a: "What stayed with me is how his mom's care is still with him. Putting vegetables in the Maggi was her way of looking after him.",
  listening_b: "What stayed with me is that her dad kept his wish to cook alive. He chose business, but he still cooked for his family.",
};

// The Next.js dev-mode badge is not part of the app; hide it. Scroll to the top so
// the "Microphone off · typed mode" status line is in every frame.
const shot = async (page, name) => {
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("saved", name, new Date().toISOString());
};

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, colorScheme: "light" });
  await page.goto(`${BASE}/table-mode`, { waitUntil: "networkidle" });
  await page.getByText("Pilot allowance left").waitFor({ timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await shot(page, "01-start");

  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Begin" }).click();

  const type = async (turn) => {
    const box = page.locator("textarea");
    await box.fill(TURNS[turn]);
  };
  await type("meal_a");
  await shot(page, "02-typed-meal-turn");
  await page.getByRole("button", { name: "Done" }).click();
  await type("meal_b");
  await page.getByRole("button", { name: "Done" }).click(); // the plate request starts here
  await type("listening_a");
  await shot(page, "03-typed-listening-turn");
  await page.getByRole("button", { name: "Done" }).click();
  await type("listening_b");
  await page.getByRole("button", { name: "Done" }).click();
  const waitingStart = Date.now();
  await shot(page, "04-waiting");

  await page.getByRole("button", { name: "See our plate" }).waitFor({ timeout: 180000 });
  console.log("plate and layer ready", Math.round((Date.now() - waitingStart) / 1000), "s after the last Done");
  await page.getByRole("button", { name: "See our plate" }).click();
  await shot(page, "05-plate-layer-shown");

  await page.getByRole("button", { name: "Hide listening layer" }).click();
  await shot(page, "06-plate-layer-hidden");
  await page.getByRole("button", { name: "Show listening layer" }).click();

  await page.locator(".food-details .detail-button").first().click();
  await shot(page, "07-food-note");
  await page.locator(".open-note").getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Name our plate" }).click();
  await shot(page, "08-naming");
  await page.getByRole("button", { name: "We've named our plate" }).click();
  await shot(page, "09-save-choice");
  await page.getByRole("button", { name: "Keep it just for us" }).click();

  await page.getByRole("button", { name: "Find our plate at MoMA" }).click();
  await page.locator(".work-card").first().waitFor({ timeout: 60000 });
  await page.waitForFunction(() => [...document.querySelectorAll(".work-card img")].every((img) => img.complete));
  await shot(page, "10-moma-shelf");
  await page.locator(".work-card").first().click();
  await shot(page, "11-moma-note");
  await page.getByRole("button", { name: "Back to our plate" }).click();

  await page.getByRole("button", { name: "Meet an earlier plate" }).click();
  await page.getByRole("button", { name: "Select this earlier plate" }).waitFor({ timeout: 15000 });
  await page.getByRole("button", { name: "Select this earlier plate" }).click();
  await shot(page, "12-earlier-plate");
  await page.getByRole("button", { name: "Meet the two stories" }).click();
  await shot(page, "13-earlier-plate-stories");

  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
