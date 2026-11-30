// Builds presentation/our-table-final.pptx from the captures and planning/29-presentation-plan.md.
// Run from the repo root:  NODE_PATH=<dir with pptxgenjs>/node_modules node presentation/build/build_deck.js
// Then run prepare_assets.py first if the captures changed.

const pptxgen = require("pptxgenjs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const A = (f) => path.join(ROOT, "presentation/assets", f);
const CAP = (f) => path.join(ROOT, "presentation/captures", f);
const OUT = path.join(ROOT, "presentation/our-table-final.pptx");

// Palette from design/studies/2026-11-30 (board 01).
const INK = "2A231D", PENCIL = "66594C", TERRA = "9A4126", LEAF = "45633A", MUSLIN = "E8DCC5", RULE = "CDBFA8", PAPER = "F4ECDD", CARD = "FBF7EF";
const HEAD = "Caveat", BODY = "Avenir Next";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in, 16:9
pres.title = "Our Table";
pres.author = "Parth and Alfonssette";
pres.subject = "MoMA x Anthropic Creative Sprint, Create Connections";
pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

pres.defineSlideMaster({
  title: "LINEN_TITLE",
  background: { path: A("linen.jpg") },
  objects: [],
});
pres.defineSlideMaster({
  title: "LINEN_CONTENT",
  background: { path: A("linen.jpg") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 1.05, fontFace: HEAD, fontSize: 50, color: INK, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.35, y: 6.95, w: 0.5, h: 0.3, fontFace: BODY, fontSize: 10, color: PENCIL, align: "right" },
});

const SHOT_LABEL = "Screenshot · /table-mode · typed run with Claude Haiku 5.5 · 30 Nov 2026";

// A capture in a quiet frame, with its label underneath.
function framed(slide, file, x, y, w, h, label, name) {
  slide.addShape(pres.shapes.RECTANGLE, { x: x - 0.06, y: y - 0.06, w: w + 0.12, h: h + 0.12, fill: { color: CARD }, line: { color: RULE, width: 0.75 },
    shadow: { type: "outer", color: "8A7A66", opacity: 0.18, blur: 6, offset: 2, angle: 90 }, objectName: `${name} frame` });
  slide.addImage({ path: file, x, y, w, h, altText: label, objectName: name });
  if (label) slide.addText(label, { x: x - 0.06, y: y + h + 0.12, w: w + 0.12, h: 0.3, fontFace: BODY, fontSize: 11, color: PENCIL, margin: 0, isTextBox: true, objectName: `${name} label` });
}

const body = (slide, text, x, y, w, h, opts = {}) => slide.addText(text, { x, y, w, h, fontFace: BODY, fontSize: 18, color: INK, valign: "top", margin: 0, paraSpaceAfter: 10, isTextBox: true, ...opts });
const hand = (slide, text, x, y, w, h, opts = {}) => slide.addText(text, { x, y, w, h, fontFace: HEAD, fontSize: 30, color: INK, valign: "top", margin: 0, isTextBox: true, ...opts });
const seatDot = (slide, x, y, color) => slide.addShape(pres.shapes.OVAL, { x, y, w: 0.2, h: 0.2, fill: { color }, line: { color } });

const SKIP3 = "\n\n3-MINUTE VERSION: SKIP THIS SLIDE.";

// ---------- 1. Title ----------
{
  const s = pres.addSlide({ masterName: "LINEN_TITLE" });
  s.addText("Our Table", { x: 0.75, y: 1.45, w: 6.4, h: 1.6, fontFace: HEAD, fontSize: 104, color: INK, margin: 0, isTextBox: true });
  body(s, "Two people tell each other a meal that reminds them of someone, then say what they heard. The table makes one plate from both meals and writes what each of them noticed around it.", 0.8, 3.2, 5.8, 1.6, { fontSize: 20, color: INK });
  s.addText([
    { text: "Parth and Alfonssette", options: { bold: true, breakLine: true } },
    { text: "MoMA × Anthropic Creative Sprint · Create Connections", options: { breakLine: true } },
    { text: "December 4, 2026" },
  ], { x: 0.8, y: 5.25, w: 5.8, h: 1.1, fontFace: BODY, fontSize: 15, color: PENCIL, margin: 0, valign: "top", isTextBox: true });
  // Storyboard panel is 404 x 357 px.
  framed(s, A("storyboard-15-panel-6.png"), 7.55, 1.0, 5.1, 5.1 * 357 / 404, "Concept storyboard, drawn before the build. Not a screenshot.", "Storyboard 15 panel 6");
  s.addNotes(`5-MINUTE · 0:00–0:20 (20 s) · Parth

"This is Our Table. Two people sit side by side at a screen that is also a table. They each tell the other about a meal that reminds them of someone. Then they tell each other what they heard."

On screen: storyboard 15, panel 6, labeled as a concept storyboard. It is an illustration made before the build, not the product.

3-MINUTE VERSION · 0:00–0:20 · Parth (keep this slide):
"Our Table. Two people sit side by side, tell each other a meal that reminds them of someone, and then say what they heard. That's the first connection. Earlier plates and MoMA's collection are the second."

2-MINUTE VERSION: keep this slide (same words as the 3-minute version).`);
}

// ---------- 2. Two connections ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Two connections", { placeholder: "title" });
  // Stage 1
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.75, w: 5.6, h: 4.4, fill: { color: CARD }, line: { color: RULE, width: 0.75 }, rectRadius: 0.12, objectName: "Stage 1 card" });
  hand(s, "1 · Between the pair", 0.95, 1.95, 5, 0.6, { fontSize: 32 });
  s.addShape(pres.shapes.OVAL, { x: 1.2, y: 2.95, w: 1.55, h: 1.55, fill: { color: TERRA, transparency: 82 }, line: { color: TERRA, width: 1.5 }, objectName: "Left seat" });
  s.addShape(pres.shapes.OVAL, { x: 4.05, y: 2.95, w: 1.55, h: 1.55, fill: { color: LEAF, transparency: 82 }, line: { color: LEAF, width: 1.5 }, objectName: "Right seat" });
  s.addText("Left seat", { x: 1.2, y: 3.5, w: 1.55, h: 0.45, fontFace: BODY, fontSize: 14, color: TERRA, bold: true, align: "center", margin: 0, isTextBox: true });
  s.addText("Right seat", { x: 4.05, y: 3.5, w: 1.55, h: 0.45, fontFace: BODY, fontSize: 14, color: LEAF, bold: true, align: "center", margin: 0, isTextBox: true });
  s.addShape(pres.shapes.LINE, { x: 2.85, y: 3.55, w: 1.1, h: 0, line: { color: INK, width: 1.5, beginArrowType: "triangle", endArrowType: "triangle" } });
  hand(s, "through listening", 1.2, 4.75, 4.4, 0.55, { fontSize: 28, align: "center", color: INK });
  body(s, "Each tells a meal memory. Each says what stayed with them from the other's.", 1.0, 5.3, 4.8, 0.75, { fontSize: 15, color: PENCIL, align: "center" });
  // Arrow between stages
  s.addShape(pres.shapes.LINE, { x: 6.35, y: 3.95, w: 0.6, h: 0, line: { color: PENCIL, width: 1.5, endArrowType: "triangle" } });
  // Stage 2
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 7.1, y: 1.75, w: 5.6, h: 4.4, fill: { color: CARD }, line: { color: RULE, width: 0.75 }, rectRadius: 0.12, objectName: "Stage 2 card" });
  hand(s, "2 · Beyond the pair", 7.45, 1.95, 5, 0.6, { fontSize: 32 });
  s.addShape(pres.shapes.OVAL, { x: 7.55, y: 3.05, w: 1.35, h: 1.35, fill: { color: PAPER }, line: { color: INK, width: 1.25 }, objectName: "Our plate" });
  s.addText("Our plate", { x: 7.55, y: 3.5, w: 1.35, h: 0.45, fontFace: BODY, fontSize: 14, color: INK, bold: true, align: "center", margin: 0, isTextBox: true });
  s.addShape(pres.shapes.LINE, { x: 9.0, y: 3.4, w: 0.75, h: -0.5, line: { color: INK, width: 1.25, endArrowType: "triangle" } });
  s.addShape(pres.shapes.LINE, { x: 9.0, y: 4.0, w: 0.75, h: 0.3, line: { color: INK, width: 1.25, endArrowType: "triangle" } });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.85, y: 2.55, w: 2.55, h: 0.7, fill: { color: MUSLIN }, line: { color: RULE }, rectRadius: 0.08 });
  s.addText("An earlier plate", { x: 9.85, y: 2.55, w: 2.55, h: 0.7, fontFace: BODY, fontSize: 15, color: INK, align: "center", valign: "middle", margin: 0, isTextBox: true });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.85, y: 3.95, w: 2.55, h: 0.7, fill: { color: MUSLIN }, line: { color: RULE }, rectRadius: 0.08 });
  s.addText("MoMA's collection", { x: 9.85, y: 3.95, w: 2.55, h: 0.7, fontFace: BODY, fontSize: 15, color: INK, align: "center", valign: "middle", margin: 0, isTextBox: true });
  hand(s, "after naming", 7.7, 4.75, 4.4, 0.55, { fontSize: 28, align: "center" });
  body(s, "Their plate joins the table's earlier plates and finds works at MoMA that share a food.", 7.5, 5.3, 4.8, 0.75, { fontSize: 15, color: PENCIL, align: "center" });
  s.addNotes(`5-MINUTE · 0:20–0:40 (20 s) · Alfonssette

"We read the prompt as two connections. First, between the two people at the table, through listening. Second, beyond them: to people who sat there before, and to MoMA's collection."${SKIP3}`);
}

// ---------- 3. Meal memories ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("What's a meal that reminds you of someone?", { placeholder: "title" });
  seatDot(s, 0.65, 2.02, TERRA);
  body(s, [{ text: "Left seat · Alfonssette", options: { bold: true, color: TERRA, breakLine: true } }, { text: "Her father's fried fish with coconut–tomato sauce. He chose business but kept cooking for the family." }], 1.0, 1.9, 3.75, 1.9, { fontSize: 17 });
  seatDot(s, 0.65, 4.22, LEAF);
  body(s, [{ text: "Right seat · Parth", options: { bold: true, color: LEAF, breakLine: true } }, { text: "His mother's vegetable Maggi. For her, vegetables were how she fed him well." }], 1.0, 4.1, 3.75, 1.9, { fontSize: 17 });
  framed(s, A("02-typed-meal-turn-crop.png"), 5.1, 1.75, 7.6, 7.6 * 720 / 1280, SHOT_LABEL + " · typed, not spoken", "Typed meal turn");
  s.addNotes(`5-MINUTE · 0:40–1:10 (30 s) · Alfonssette, then Parth

A: "Here is our own pair. My memory is my father's fried fish with coconut–tomato sauce. He went into business, but he wanted to be a chef, and he kept cooking for us."

P: "Mine is my mother's vegetable Maggi. Some people would never add vegetables. For her, it was how she fed me well."

On screen: the left seat's typed meal memory. Turns are typed for now; the microphone is off. The words in the box were written for this capture from our two memories.

3-MINUTE VERSION · 0:20–1:00 (40 s) · keep this slide and say both memories AND both answers here:
A: "Our pair: my father's fried fish with coconut–tomato sauce. He went into business but kept cooking for us."
P: "My mother's vegetable Maggi, how she fed me well. Then each of us told the other what stayed with us."
A: "I said his mother's care is still with him."
P: "I said her father kept his wish to cook alive."`);
}

// ---------- 4. Listening ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("What stayed with you? And why that one?", { placeholder: "title" });
  framed(s, A("03-typed-listening-turn-crop.png"), 0.65, 1.75, 7.6, 7.6 * 787 / 1850, SHOT_LABEL + " · typed, not spoken", "Typed listening turn");
  seatDot(s, 8.65, 2.02, LEAF);
  body(s, [{ text: "Parth heard", options: { bold: true, color: LEAF, breakLine: true } }, { text: "Her father kept his wish to cook alive at home." }], 9.0, 1.9, 3.7, 1.5, { fontSize: 17 });
  seatDot(s, 8.65, 3.57, TERRA);
  body(s, [{ text: "Alfonssette heard", options: { bold: true, color: TERRA, breakLine: true } }, { text: "His mother's care is still with him." }], 9.0, 3.45, 3.7, 1.5, { fontSize: 17 });
  hand(s, "Each says it to the other first, then types it.", 8.65, 4.95, 4.05, 1.1, { fontSize: 26, color: PENCIL });
  s.addNotes(`5-MINUTE · 1:10–1:40 (30 s) · Parth, then Alfonssette

P: "Then each of us answers a second question, out loud, to the other person. I said what stayed with me was that her father kept his wish to cook alive at home."

A: "And what stayed with me was how his mother's care is still with him. Those answers are the part we care about."

While they type, Claude is already drawing the plate from the two meal memories (the line under the box says so).${SKIP3} (Both answers are said on slide 3 instead.)`);
}

// ---------- 5. Two layers ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Same plate, two layers", { placeholder: "title" });
  const w = 5.2, h = w * 824 / 1040;
  hand(s, "Listening layer hidden", 0.65, 1.45, w, 0.5, { fontSize: 26, color: PENCIL });
  framed(s, A("06-plate-layer-hidden-crop.png"), 0.65, 1.95, w, h, "", "Plate, layer hidden");
  hand(s, "Listening layer shown", 7.45, 1.45, w, 0.5, { fontSize: 26, color: PENCIL });
  framed(s, A("05-plate-layer-shown-crop.png"), 7.45, 1.95, w, h, "", "Plate, layer shown");
  s.addText([{ text: "Layer 1, food: ", options: { bold: true } }, { text: "one drawing by Claude from both meal memories. It doesn't change." }],
    { x: 0.6, y: 6.2, w: 5.3, h: 0.55, fontFace: BODY, fontSize: 14, color: INK, margin: 0, valign: "top", isTextBox: true });
  s.addText([{ text: "Layer 2, listening: ", options: { bold: true } }, { text: "words and a small drawing from what each person noticed." }],
    { x: 7.4, y: 6.2, w: 5.3, h: 0.55, fontFace: BODY, fontSize: 14, color: INK, margin: 0, valign: "top", isTextBox: true });
  s.addText(SHOT_LABEL + " · same crop of both frames", { x: 0.6, y: 6.85, w: 11, h: 0.3, fontFace: BODY, fontSize: 11, color: PENCIL, margin: 0, isTextBox: true });
  s.addNotes(`5-MINUTE · 1:40–2:25 (45 s) · Parth, Alfonssette, Parth

If a laptop drives the screen, switch to /table-mode at the reveal and use the real "Hide listening layer" button. Otherwise talk over these two frames (left = hidden, right = shown).

P: "The table makes one plate from both memories: fried fish in coconut–tomato sauce beside vegetable Maggi. Claude draws it once, after both meal memories, and it never changes."

(Toggle the layer on, or point to the right frame.)

A: "This is the second layer. It comes only from what we said about each other's stories. Watch the plate."

(Toggle off, then on.)

P: "The food stays the same. The words around it change, because of what each of us heard."

3-MINUTE VERSION · 1:00–1:40 (40 s) · keep this slide:
A: "The table makes one food drawing from both memories. It never changes."
(Toggle on.)
P: "This layer comes only from listening. 'A father's cooking wish kept alive' sits under her story and credits me. 'Vegetables stirred into Maggi as an everyday way of caring' sits under mine and credits her. Same food. Different words, because of what we heard."

2-MINUTE VERSION: keep this slide (3-minute words).`);
}

// ---------- 6. What listening changed ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Everything listening changed", { placeholder: "title" });
  const hdr = (t) => ({ text: t, options: { bold: true, color: PENCIL, fontSize: 14, fill: { color: MUSLIN } } });
  const cell = (t, o = {}) => ({ text: t, options: { fontSize: 16, color: INK, ...o } });
  const rows = [
    [hdr("On the plate"), hdr("Layer hidden"), hdr("Layer shown")],
    [cell("Food drawing", { bold: true }), cell("Fried fish in coconut–tomato sauce, vegetable Maggi"), cell("Identical")],
    [cell("Under Alfonssette's story", { bold: true, color: TERRA }), cell("Nothing", { color: PENCIL }),
      cell([{ text: "A father's cooking wish kept alive beside his business work", options: { fontFace: HEAD, fontSize: 22, breakLine: true } }, { text: "Noticed by Parth · paraphrase", options: { fontSize: 13, color: PENCIL } }])],
    [cell("Under Parth's story", { bold: true, color: LEAF }), cell("Nothing", { color: PENCIL }),
      cell([{ text: "Vegetables stirred into Maggi as an everyday way of caring", options: { fontFace: HEAD, fontSize: 22, breakLine: true } }, { text: "Noticed by Alfonssette · paraphrase", options: { fontSize: 13, color: PENCIL } }])],
    [cell("Small drawing", { bold: true }), cell("None", { color: PENCIL }), cell("A kitchen utensil, captioned “Experimenting and cooking for the family in the kitchen.”")],
  ];
  s.addTable(rows, { x: 0.6, y: 1.7, w: 12.1, colW: [2.8, 3.4, 5.9], fontFace: BODY, border: { type: "solid", pt: 0.75, color: RULE }, fill: { color: CARD }, valign: "middle", margin: [0.06, 0.15, 0.06, 0.15], rowH: [0.4, 0.7, 0.95, 0.95, 0.7] });
  body(s, "Each phrase is Claude's paraphrase of what the listener typed, placed under the story it came from and credited to the person who noticed it.", 0.6, 6.55, 11.6, 0.4, { fontSize: 14, color: PENCIL });
  s.addNotes(`5-MINUTE · 2:25–2:50 (25 s) · Alfonssette

"Here is everything listening changed. Two phrases, each placed under the story it came from, each credited to the person who noticed it, and one small drawing. Nothing in the food. The plate shows what each of us heard."

All rows are read from the 30 Nov typed run (captures 05 and 06). The phrases are paraphrases, not quotations.${SKIP3}`);
}

// ---------- 7. Naming ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Name it by hand", { placeholder: "title" });
  hand(s, "Write it together on the paper card.", 0.65, 1.9, 4.1, 1.3, { fontSize: 34 });
  body(s, "The screen waits. It doesn't read the card. The handwriting stays theirs.", 0.65, 3.35, 3.9, 1.3, { fontSize: 18 });
  body(s, "Hold up the real card here.", 0.65, 4.75, 3.9, 0.5, { fontSize: 15, color: PENCIL, italic: true });
  framed(s, A("08-naming-crop.png"), 5.1, 1.75, 7.6, 7.6 * 950 / 1840, SHOT_LABEL, "Naming step");
  s.addNotes(`5-MINUTE · 2:50–3:05 (15 s) · Parth · hold up the real card and pen

"Then they name it together, on a paper card, with a pen. The screen waits. It doesn't read the card. The handwriting stays theirs."

To add on December 3: photo S8p, our hands with the card and pen, labeled "Staged by the team". Don't invent a plate name for the slide; use the card we actually write.

3-MINUTE VERSION · 1:40–2:05 (25 s) · keep this slide, and cover the earlier plate here (slide 8 is skipped):
A: "They name the plate on a paper card. Then the table opens to an earlier plate and the two stories behind it. The one we have was saved in our own test run; no visitors have used it yet."`);
}

// ---------- 8. Earlier plate ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("An earlier plate", { placeholder: "title" });
  framed(s, A("13-earlier-plate-stories-crop.png"), 7.35, 1.55, 4.55, 4.55 * 804 / 780, "Screenshot, note only · typed run · 30 Nov 2026", "Earlier plate stories");
  hand(s, "After naming, the table opens outward.", 0.65, 1.7, 6.0, 1.3, { fontSize: 36 });
  body(s, "Pick a plate an earlier pair left and meet the two stories that made it.", 0.65, 3.2, 5.8, 1.0, { fontSize: 20 });
  body(s, "A plate is kept only if both seats agree. It keeps paraphrases and the drawing, not typed words.", 0.65, 4.25, 5.8, 1.0, { fontSize: 17, color: PENCIL });
  body(s, "This one was saved by our own test run earlier on 30 Nov. No visitor plates exist yet.", 0.65, 5.3, 5.8, 0.9, { fontSize: 17, color: TERRA, bold: true });
  s.addNotes(`5-MINUTE · 3:05–3:30 (25 s) · Alfonssette

"After naming, the table opens outward. You can choose an earlier plate and meet the two stories that made it. A plate stays only if both people agree, and it keeps paraphrases, not their words. This one is from our own test run earlier that day; no visitors have used the table yet."

Note: the saved plate is our own fish/Maggi test pair, so the stories look familiar. The earlier fictional soup/bread example only appears when no saved plates exist.${SKIP3} (Mention it in one sentence on slide 7.)`);
}

// ---------- 9. MoMA ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Our plate at MoMA", { placeholder: "title" });
  framed(s, A("11-moma-note-crop.png"), 5.1, 1.75, 7.6, 7.6 * 885 / 1850, SHOT_LABEL, "MoMA shelf with note");
  body(s, "The table searches MoMA's collection titles for the plate's foods. With Claude on, it picks up to three and says why, labeled as interpretation.", 0.65, 1.85, 4.0, 1.9, { fontSize: 17 });
  s.addText([
    { text: "Charles Nègre, ", options: { breakLine: false } }, { text: "The Coconut Merchant", options: { italic: true } }, { text: ", c. 1852", options: { breakLine: true } },
    { text: "Grasoli-Werk Gebr. Grah, ", options: {} }, { text: "Tomato Knife", options: { italic: true } }, { text: ", c. 1950", options: { breakLine: true } },
    { text: "Helen Torr, ", options: {} }, { text: "Basket of Vegetables", options: { italic: true } }, { text: ", 1928–29" },
  ], { x: 0.65, y: 3.8, w: 4.2, h: 1.8, fontFace: BODY, fontSize: 14, color: INK, margin: 0, valign: "top", paraSpaceAfter: 6, isTextBox: true });
  body(s, "Each links to moma.org. Without Claude, the shelf shows plain title matches.", 0.65, 5.75, 4.0, 0.8, { fontSize: 14, color: PENCIL });
  s.addNotes(`5-MINUTE · 3:30–4:00 (30 s) · Parth

"Then the plate reaches MoMA's collection. The table searches collection titles for the foods on your plate, and Claude picks a few and says why. For ours it found Charles Nègre's The Coconut Merchant, a tomato knife, and Helen Torr's Basket of Vegetables. Each links to moma.org. The table labels Claude's reasons as interpretation."

If the live shelf shows different works, name what is on screen instead. Results vary between searches. Earlier runs found Dimitrije Martinovic's "My Mother Makes Soup Noodles...My Father Cuts a Simple Thread", Olalekan Jeyifous's "Made With Love: Noodles" and Brancusi's "Fish".

Open question for organizers: may MoMA collection thumbnails appear in submitted materials? Until answered they appear only inside our app's frame with title, artist and link.

3-MINUTE VERSION · 2:05–2:30 (25 s) · keep this slide:
P: "And to MoMA's collection. The table searches titles for the foods on your plate. For ours: Charles Nègre's The Coconut Merchant and Helen Torr's Basket of Vegetables. Claude's reasons are labeled as interpretation."`);
}

// ---------- 10. How Claude is used ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("How Claude is used", { placeholder: "title" });
  const boxes = [
    ["Memories → plate", "After both meal memories, Claude Haiku 5.5 draws the food as simple line shapes the table checks before showing."],
    ["Listening → words", "After both answers, a separate call writes each phrase and picks a small drawing. It gets the food names, not the drawing, so the food can't change."],
    ["Rules it enforces", "Every food must quote the speaker's typed words. A “quote” that doesn't match is relabeled paraphrase. Spending stops at $1.50."],
  ];
  boxes.forEach(([h, t], i) => {
    const x = 0.6 + i * 4.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.75, w: 3.8, h: 2.9, fill: { color: CARD }, line: { color: RULE, width: 0.75 }, rectRadius: 0.1, objectName: `Claude box ${i + 1}` });
    hand(s, h, x + 0.25, 1.95, 3.35, 0.7, { fontSize: 30, valign: "middle" });
    body(s, t, x + 0.25, 2.9, 3.35, 1.65, { fontSize: 15 });
  });
  const stat = (x, big, small) => {
    s.addText(big, { x, y: 4.95, w: 3.8, h: 0.9, fontFace: HEAD, fontSize: 54, color: TERRA, margin: 0, isTextBox: true });
    body(s, small, x, 5.85, 3.8, 0.7, { fontSize: 14, color: PENCIL });
  };
  stat(0.6, "about 45 s", "from the last answer to the finished plate (46 and 47 s in two runs)");
  stat(4.7, "about 1¢", "or less per pair for the plate, the words and the MoMA picks ($0.0067 in the run shown)");
  stat(8.8, "typed", "not spoken yet. The run shown: 30 Nov 2026, logged in the table's spending ledger");
  s.addNotes(`5-MINUTE · 4:00–4:25 (25 s) · Alfonssette · Version B (a logged typed run exists)

"We've run a typed version where Claude does both jobs. It can only use foods the speaker actually typed, and if it calls something a quote and the words don't match, the table relabels it. It takes about forty-five seconds and costs about a cent a pair or less. Everything you saw today was typed, not spoken."

Evidence: web/.data/claude-ledger.json (git-ignored) entries at 23:08–23:11 UTC on 30 Nov; timings printed by presentation/captures/capture.cjs. The first pair of the day cost about 1.1 cents (the ledger shows two plate calls before its listening layer); the two capture runs cost about 0.66 and 0.67 cents.${SKIP3} (Slide 11 says the typed run is real.)`);
}

// ---------- 11. What's real ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("What's real today", { placeholder: "title" });
  const w = 4.6, h = w * 824 / 1040;
  framed(s, A("05-plate-layer-shown-crop.png"), 0.65, 1.7, w, h, "Screenshot · typed run · 30 Nov 2026", "Plate with listening layer");
  hand(s, "Working", 5.75, 1.6, 3.3, 0.6, { fontSize: 32, color: LEAF });
  body(s, [
    { text: "Typed encounter: Claude draws the plate and writes the listening layer", options: { bullet: true, breakLine: true } },
    { text: "Hide and show the layer", options: { bullet: true, breakLine: true } },
    { text: "Naming on a paper card", options: { bullet: true, breakLine: true } },
    { text: "Saved plates, only with both seats' agreement", options: { bullet: true, breakLine: true } },
    { text: "MoMA collection matches", options: { bullet: true } },
  ], 5.75, 2.25, 3.4, 3.2, { fontSize: 15, paraSpaceAfter: 6 });
  hand(s, "Not yet", 9.45, 1.6, 3.3, 0.6, { fontSize: 32, color: TERRA });
  body(s, [
    { text: "Speech: turns are typed; microphones are planned", options: { bullet: true, breakLine: true } },
    { text: "Anyone outside our team at the table", options: { bullet: true, breakLine: true } },
    { text: "Translation", options: { bullet: true } },
  ], 9.45, 2.25, 3.3, 3.2, { fontSize: 15, paraSpaceAfter: 6 });
  hand(s, "Our Table doesn't make the connection for people. It gives them a plate that shows they listened.", 5.75, 5.3, 7.0, 1.3, { fontSize: 30 });
  s.addNotes(`5-MINUTE · 4:25–4:50 (25 s) · Parth, then Alfonssette

P: "What works today is everything you saw, typed instead of spoken. The limitation: no one outside our team has sat at this table yet, and it doesn't listen through a microphone yet."

A: "Our Table doesn't make the connection for people. It gives them a plate that shows they listened."

3-MINUTE VERSION · 2:30–2:55 (25 s) · keep this slide:
A: "Everything you saw runs today, typed, with our own two stories. The limitation: nobody outside our team has used it, and it doesn't listen through a microphone yet."
P: "Our Table gives two people a plate that shows they listened."

2-MINUTE VERSION: keep this slide (3-minute words) and leave the MoMA slide out.`);
}

pres.writeFile({ fileName: OUT }).then((f) => console.log("wrote", f));
