// Builds presentation/our-table-final.pptx from the captures and planning/29-presentation-plan.md.
// Run from the repo root:  NODE_PATH=<dir with pptxgenjs>/node_modules node presentation/build/build_deck.js
// Run prepare_assets.py first if the captures changed (build.sh does both).
//
// Story order (handoffs/ten-point-plan.md): open on the finished table, rewind through the five
// questions, demo live with a volunteer, place the work in the shared-meal tradition, close.

const pptxgen = require("pptxgenjs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const A = (f) => path.join(ROOT, "presentation/assets", f);
const OUT = path.join(ROOT, "presentation/our-table-final.pptx");

// Palette from the table itself: gouache ink, terracotta, the right seat's leaf green, the left seat's cobalt.
const INK = "2A231D", PENCIL = "66594C", TERRA = "9A4126", LEAF = "45633A", COBALT = "3D5A9E", RULE = "CDBFA8", CARD = "FBF7EF", MUSLIN = "E8DCC5";
const HEAD = "Caveat", BODY = "Avenir Next";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in, 16:9
pres.title = "Our Table";
pres.author = "Parth and Alfonssette";
pres.subject = "MoMA x Anthropic Creative Sprint, Create Connections";
pres.theme = { headFontFace: HEAD, bodyFontFace: BODY };

pres.defineSlideMaster({ title: "BLEED", background: { color: "EFE6D6" }, objects: [] });
pres.defineSlideMaster({
  title: "LINEN_CONTENT",
  background: { path: A("linen.jpg") },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 1.05, fontFace: HEAD, fontSize: 50, color: INK, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.35, y: 6.95, w: 0.5, h: 0.3, fontFace: BODY, fontSize: 10, color: PENCIL, align: "right" },
});

// Every app frame in this deck is staged: /table-mode in corner seating with every /api/live/* answer
// served from presentation/captures/fixtures.json. Say so under each one.
const STAGED = "Screenshot · /table-mode, corner seating · staged with fixture data, no Claude call";

function framed(slide, file, x, y, w, h, label, name) {
  slide.addShape(pres.shapes.RECTANGLE, { x: x - 0.06, y: y - 0.06, w: w + 0.12, h: h + 0.12, fill: { color: CARD }, line: { color: RULE, width: 0.75 },
    shadow: { type: "outer", color: "8A7A66", opacity: 0.18, blur: 6, offset: 2, angle: 90 }, objectName: `${name} frame` });
  slide.addImage({ path: file, x, y, w, h, altText: label || name, objectName: name });
  if (label) slide.addText(label, { x: x - 0.06, y: y + h + 0.12, w: w + 0.12, h: 0.3, fontFace: BODY, fontSize: 11, color: PENCIL, margin: 0, isTextBox: true, objectName: `${name} label` });
}
const body = (slide, text, x, y, w, h, opts = {}) => slide.addText(text, { x, y, w, h, fontFace: BODY, fontSize: 18, color: INK, valign: "top", margin: 0, paraSpaceAfter: 10, isTextBox: true, ...opts });
const hand = (slide, text, x, y, w, h, opts = {}) => slide.addText(text, { x, y, w, h, fontFace: HEAD, fontSize: 30, color: INK, valign: "top", margin: 0, isTextBox: true, ...opts });
const tag = (slide, text, x, y, w, color = TERRA) => slide.addText(text, { x, y, w, h: 0.32, fontFace: BODY, fontSize: 12, bold: true, color, margin: 0, isTextBox: true, charSpacing: 1 });

const SKIP3 = "\n\n3-MINUTE VERSION: SKIP THIS SLIDE.";

// ---------- 1. The finished table ----------
{
  const s = pres.addSlide({ masterName: "BLEED" });
  s.addImage({ path: A("finished-table.png"), x: 0, y: 0, w: 13.333, h: 7.5, altText: "The table at the end of an encounter: the dish painted inside both plates, earlier pairs' drawings on the cloth and their dishes on the open table", objectName: "Finished table" });
  // The open table, between the candle and the earlier dishes, is empty in this frame.
  s.addShape(pres.shapes.RECTANGLE, { x: 4.75, y: 0.62, w: 5.95, h: 2.5, fill: { color: CARD, transparency: 6 }, line: { color: RULE, width: 0.75 }, objectName: "Title card" });
  s.addText("Our Table", { x: 5.0, y: 0.68, w: 5.5, h: 1.0, fontFace: HEAD, fontSize: 64, color: INK, margin: 0, isTextBox: true });
  body(s, "Two strangers at a table corner. Their dish is painted inside both plates. The cloth holds what earlier pairs left.", 5.0, 1.68, 5.5, 0.7, { fontSize: 14 });
  s.addText("Parth and Alfonssette · MoMA × Anthropic Creative Sprint · Create Connections", { x: 5.0, y: 2.38, w: 5.6, h: 0.3, fontFace: BODY, fontSize: 10.5, color: PENCIL, margin: 0, isTextBox: true });
  s.addText("Staged screenshot of /table-mode: fixture data, no Claude call. The other pairs are invented for the capture.", { x: 5.0, y: 2.68, w: 5.6, h: 0.4, fontFace: BODY, fontSize: 9.5, color: PENCIL, margin: 0, isTextBox: true });
  s.addNotes(`5-MINUTE · 0:00–0:20 (20 s) · Parth

"This is Our Table, at the end of an encounter. Two strangers sat at this corner, one on each side. The dish in the middle of each plate is theirs, made from both of their meals. The small drawings on the cloth, and the dishes up here, were left by the pairs before them. How did it get like this?"

On screen: a staged frame. The app is real; the dish, words and earlier pairs come from fixture data, not a live run. Don't call it a visitor's table.

3-MINUTE VERSION · 0:00–0:15: same words, drop the last two sentences except "How did it get like this?"`);
}

// ---------- 2. Rewind: five questions ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Rewind: five questions", { placeholder: "title" });
  const rows = [
    ["Q1", "What did you eat today, and where were you when you ate it?", "Warm-up, out loud. Not recorded."],
    ["Q2", "What's a meal that reminds you of someone?", "Each tells one. The listener asks one question back. Recorded."],
    ["Q3", "What's something good that happened to you recently?", "Out loud, not recorded. The dish is drawn meanwhile."],
    ["Q4", "What's one detail from your partner's story that stayed with you, and why?", "Recorded. That detail goes on the tablecloth."],
    ["Q5", "What would you name it?", "Written together on a paper card."],
  ];
  rows.forEach(([q, text, note], i) => {
    const y = 1.6 + i * 1.08;
    s.addShape(pres.shapes.OVAL, { x: 0.65, y: y + 0.05, w: 0.7, h: 0.7, fill: { color: i === 1 || i === 3 ? TERRA : MUSLIN }, line: { color: i === 1 || i === 3 ? TERRA : RULE } });
    s.addText(q, { x: 0.65, y: y + 0.05, w: 0.7, h: 0.7, fontFace: BODY, fontSize: 15, bold: true, color: i === 1 || i === 3 ? "FFFFFF" : INK, align: "center", valign: "middle", margin: 0, isTextBox: true });
    hand(s, text, 1.6, y - 0.02, 7.2, 0.9, { fontSize: 27, valign: "middle" });
    body(s, note, 9.0, y + 0.08, 3.7, 0.8, { fontSize: 14, color: PENCIL, valign: "middle" });
  });
  s.addNotes(`5-MINUTE · 0:20–0:50 (30 s) · Alfonssette

"Let's rewind. The table asks five questions. A warm-up: what did you eat today. Then a meal that reminds you of someone. Then something good that happened to you, just out loud. Then the one that matters most: what stayed with you from the other person's story, and why. And last, they name what they made, on paper."

Only Q2 and Q4 are recorded (terracotta circles). Q1 and Q3 stay between the two people.

3-MINUTE VERSION · 0:15–0:40: same words.`);
}

// ---------- 3. Claude as the third guest ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Claude is the third guest", { placeholder: "title" });
  const w = 7.4, h = w * 527 / 1050;
  framed(s, A("t02-meal-turn-left-mat.png"), 5.3, 1.65, w, h, STAGED + " · left seat's mat, turned upright", "Meal memory turn");
  hand(s, "It listens for what two stories share.", 0.65, 1.65, 4.3, 1.4, { fontSize: 36 });
  body(s, "Each seat's placemat holds that person's question and words, turned to face them.", 0.65, 3.2, 4.3, 1.0, { fontSize: 17 });
  body(s, "In these frames the turns are typed; the people say them to each other first.", 0.65, 4.3, 4.3, 1.0, { fontSize: 15, color: PENCIL });
  s.addNotes(`5-MINUTE · 0:50–1:15 (25 s) · Parth

"Claude sits at the table as a third guest. It doesn't talk. It listens for what the two stories share. Here is the left seat's meal memory, her father's fried fish in coconut and tomato sauce. He went into business but kept cooking for the family. Mine was my mother's vegetable Maggi."

The words in the box are our own two memories, typed for the capture.${SKIP3} (Say "Claude listens as a third guest" on slide 4 instead.)`);
}

// ---------- 4. One dish from both meals ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("One dish from both meals", { placeholder: "title" });
  const w = 7.6, h = w * 528 / 1326;
  framed(s, A("t06-dish-in-both-plates-mat.png"), 0.65, 1.6, w, h, STAGED + " · right seat's mat", "Dish in the right seat's plate");
  hand(s, "“A parent's cooking from each side: the father's fish in its sauce beside the mother's vegetable Maggi.”", 8.7, 1.55, 4.1, 2.1, { fontSize: 25 });
  body(s, "The one line on the link. It opens with each food's note, marked as interpretation. (Fixture wording.)", 8.7, 3.7, 4.1, 0.9, { fontSize: 13, color: PENCIL });
  const dd = 1.6;
  [1, 2, 3, 4].forEach((n, i) => s.addImage({ path: A(`earlier-dish-${n}.png`), x: 0.65 + i * (dd + 0.4), y: 5.0, w: dd, h: dd, altText: "An earlier staged pair's dish, painted from the same food forms", objectName: `Earlier dish ${n}` }));
  s.addText("Other dishes from the same 17 painted forms · staged pairs, close-up", { x: 0.65, y: 5.0 + dd + 0.06, w: 7.6, h: 0.28, fontFace: BODY, fontSize: 10.5, color: PENCIL, margin: 0, isTextBox: true });
  s.addText("about 3 s", { x: 8.7, y: 4.75, w: 4.1, h: 0.75, fontFace: HEAD, fontSize: 46, color: TERRA, margin: 0, isTextBox: true });
  body(s, "to draw the dish, during Q3", 8.7, 5.45, 4.1, 0.35, { fontSize: 13, color: PENCIL });
  s.addText("about $0.0006", { x: 8.7, y: 5.85, w: 4.1, h: 0.75, fontFace: HEAD, fontSize: 46, color: TERRA, margin: 0, isTextBox: true });
  body(s, "per plate on Claude Haiku 5.5 (measured)", 8.7, 6.55, 4.1, 0.35, { fontSize: 13, color: PENCIL });
  s.addNotes(`5-MINUTE · 1:15–1:45 (30 s) · Alfonssette

"From the two meal memories Claude makes one dish: my father's fish in its sauce, next to his mother's vegetable Maggi. Both people's food stays recognisable. And it says, in one line, what links them: a parent's cooking from each side. It picks from seventeen food forms we drew, painted in a gouache and coloured-pencil style, so the dish takes about three seconds, while the pair is still talking about good news."

Figures are measured (planning/11 D22, design/studies/2026-12-01/plate-library): plate about 3 s, about $0.0006 per plate on Claude Haiku 5.5. The dish, the link line and the four small dishes are fixture data drawn by the app's food library, not Claude outputs.

3-MINUTE VERSION · 0:40–1:10: start with "Claude listens as a third guest. From the two meal memories it makes one dish…" and drop the last sentence.`);
}

// ---------- 5. The rims change ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("“What stayed with you” paints the rim", { placeholder: "title" });
  const d = 2.75;
  framed(s, A("rim-before.png"), 0.7, 1.75, d, d, "", "Rim before");
  framed(s, A("rim-after.png"), 3.9, 1.75, d, d, "", "Rim after");
  tag(s, "BEFORE Q4", 0.7, 4.65, d, PENCIL);
  tag(s, "AFTER THE RIGHT SEAT'S Q4", 3.9, 4.65, d, LEAF);
  s.addText(STAGED, { x: 0.65, y: 5.05, w: 6.1, h: 0.5, fontFace: BODY, fontSize: 10.5, color: PENCIL, margin: 0, isTextBox: true });
  hand(s, "A father's cooking wish kept alive beside his business work", 7.3, 1.7, 5.4, 1.1, { fontSize: 28, color: INK });
  body(s, [{ text: "Left seat's story · noticed by the right seat · paraphrase", options: { color: LEAF, bold: true } }], 7.3, 2.85, 5.4, 0.4, { fontSize: 13 });
  hand(s, "Vegetables stirred into Maggi as an everyday way of caring", 7.3, 3.4, 5.4, 1.1, { fontSize: 28, color: INK });
  body(s, [{ text: "Right seat's story · noticed by the left seat · paraphrase", options: { color: COBALT, bold: true } }], 7.3, 4.55, 5.4, 0.4, { fontSize: 13 });
  body(s, "Each answer paints that person's rim, and Claude writes what each listener noticed beside the dish. The food doesn't change. About 5 s for this listening layer (measured).", 7.3, 5.15, 5.4, 1.4, { fontSize: 15, color: PENCIL });
  s.addNotes(`5-MINUTE · 1:45–2:15 (30 s) · Parth

"Then each tells the other what stayed with them. When you answer, the rim of your plate paints in. What I noticed in her story goes on the table: a father's cooking wish kept alive beside his business work. What she noticed in mine: vegetables stirred into Maggi as an everyday way of caring. The food stays the same. Only what we heard is added."

The two phrases are paraphrases Claude wrote in our logged typed run on 30 November, reused in the fixture. The listening layer took about 5 s in measured runs.

3-MINUTE VERSION · 1:10–1:40: same words.`);
}

// ---------- 6. Named on paper ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("They name it on paper", { placeholder: "title" });
  const w = 8.0, h = w * 528 / 1326;
  framed(s, A("t08-naming-mat.png"), 4.7, 1.75, w, h, STAGED, "Naming step");
  hand(s, "Write it together on the paper card.", 0.65, 1.8, 3.8, 1.3, { fontSize: 34 });
  body(s, "The screen waits. It doesn't read the card. The name and the handwriting stay with the pair.", 0.65, 3.2, 3.7, 1.4, { fontSize: 17 });
  body(s, "Hold up the real card here.", 0.65, 4.8, 3.7, 0.5, { fontSize: 15, color: PENCIL, italic: true });
  s.addNotes(`5-MINUTE · 2:15–2:30 (15 s) · Alfonssette · hold up the real card and pen

"Last, they name the dish together, by hand, on a card. The screen doesn't read it. The name stays theirs."

Don't invent a dish name for the slide; use the card we actually write.

3-MINUTE VERSION · 1:40–1:50: first sentence only.`);
}

// ---------- 7. The table keeps a trace ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("The table keeps a trace", { placeholder: "title" });
  const w = 8.2, h = w * 536 / 1375;
  framed(s, A("open-table.png"), 0.65, 1.65, w, h, STAGED + " · earlier pairs invented for the capture", "Open table after naming");
  body(s, "If both agree, their Q4 details stay on the cloth as small drawings, never words.", 9.25, 1.7, 3.5, 1.5, { fontSize: 17 });
  body(s, "After naming, earlier pairs' dishes rest on the open table. Tap one and it slides to the corner where the two mats meet.", 9.25, 3.25, 3.5, 1.9, { fontSize: 17 });
  body(s, "Saved plates stay on this computer and keep paraphrases, not typed words.", 9.25, 5.2, 3.5, 1.0, { fontSize: 14, color: PENCIL });
  s.addNotes(`5-MINUTE · 2:30–2:55 (25 s) · Parth

"If both people agree, they leave their plate. The details they chose become small drawings on the tablecloth, so the cloth fills up through the day. And after naming, the dishes of earlier pairs rest on the open table. You can pull one over and look at it together."

The earlier pairs in this frame are invented for the capture. No visitor has used the table yet.

3-MINUTE VERSION · 1:50–2:05: first two sentences.`);
}

// ---------- 8. Live demo (planned) ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Live: a stranger sits down", { placeholder: "title" });
  tag(s, "PLANNED · NOT YET REHEARSED", 0.65, 1.45, 6, TERRA);
  hand(s, "A volunteer from the audience takes one side of the corner. One of us takes the other.", 0.65, 1.9, 6.4, 1.6, { fontSize: 32 });
  body(s, [
    { text: "Each says a meal that reminds them of someone", options: { bullet: { type: "number" }, breakLine: true } },
    { text: "Each says what stayed with them", options: { bullet: { type: "number" }, breakLine: true } },
    { text: "Their dish appears in both plates", options: { bullet: { type: "number" } } },
  ], 0.65, 3.75, 6.2, 1.8, { fontSize: 17, paraSpaceAfter: 8 });
  const w = 5.3, d = w * 527 / 1050;
  framed(s, A("t04-listening-turn-left-mat.png"), 7.4, 1.9, w, d, STAGED, "Listening turn");
  body(s, "If anything fails on stage, go back to slides 4 and 5. Don't troubleshoot live.", 7.4, 1.9 + d + 0.75, w, 0.8, { fontSize: 14, color: PENCIL });
  s.addNotes(`5-MINUTE · 2:55–4:05 (about 70 s) · both · PLANNED, NOT DONE

"Let's try it. Would someone come and sit at the corner with me?"

Plan: one of us and one volunteer do Q2 and Q4 only, briefly. Skip Q1 and Q3 for time, and say so. The dish takes about 3 s and the listening layer about 5 s, so the reveal comes quickly after the last answer.

This depends on: the ViewSonic touchscreen at the venue, the microphones, network, and the Claude key on the demo laptop. None of this has been tested in the room. If any part isn't ready on December 4, drop this slide and say: "We'd planned to show it live; here's what it looks like" over slides 4–5.

Nobody outside our team has sat at the table yet. Testing with at least three pairs of strangers is planned before Thursday. Don't say it has happened until it has.

3-MINUTE VERSION: skip the live demo unless the organizers confirm extra time; the rewind slides carry the story.`);
}

// ---------- 9. Shared meals in art ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  s.addText("Artists have shared meals before", { placeholder: "title" });
  hand(s, "Sharing a meal as art is a long tradition. What's new here: the conversation leaves a physical trace.", 0.65, 1.9, 7.2, 2.6, { fontSize: 38 });
  body(s, "A dish made from two people's memories, the detail each heard, painted on the plate and the cloth, and a name in their own hand.", 0.65, 4.7, 6.8, 1.4, { fontSize: 17, color: PENCIL });
  const w = 4.3;
  framed(s, A("our-dish-closeup.png"), 8.4, 1.6, w, w, "Our pair's dish, painted in gouache and coloured pencil · staged, close-up", "Our dish close-up");
  s.addNotes(`5-MINUTE · 4:05–4:25 (20 s) · Alfonssette

"Artists have made shared meals into art for a long time, and we're building on that. What's new is that the conversation leaves a physical trace: a dish from two memories, what each person heard, and a name in their own hand."

If you name a specific precedent, check the artist, title and date first. Nothing on this slide names one.

3-MINUTE VERSION · 2:05–2:20: same words.`);
}

// ---------- 10. Close ----------
{
  const s = pres.addSlide({ masterName: "LINEN_CONTENT" });
  hand(s, "“A table is a conduit with a person at each end.”", 0.9, 1.6, 11.5, 2.4, { fontSize: 60, align: "center", valign: "middle" });
  s.addText("Our Table · Parth and Alfonssette", { x: 0.9, y: 4.1, w: 11.5, h: 0.4, fontFace: BODY, fontSize: 16, color: PENCIL, align: "center", margin: 0, isTextBox: true });
  s.addShape(pres.shapes.LINE, { x: 2.5, y: 4.85, w: 8.3, h: 0, line: { color: RULE, width: 0.75 } });
  body(s, [
    { text: "Built: ", options: { bold: true, color: LEAF } },
    { text: "the corner table, the five questions, the dish in both plates, the rims, the cloth and earlier dishes." },
  ], 2.5, 5.05, 8.3, 0.6, { fontSize: 14 });
  body(s, [
    { text: "Planned, not done: ", options: { bold: true, color: TERRA } },
    { text: "testing with pairs of strangers, and today's live demo. The screenshots are staged with fixture data." },
  ], 2.5, 5.65, 8.3, 0.6, { fontSize: 14 });
  s.addNotes(`5-MINUTE · 4:25–4:45 (20 s) · Parth

"A table is a conduit with a person at each end. Our Table makes what passes between them visible, and leaves it on the cloth for the next two people. Thank you."

Keep the status lines on screen; read them only if asked. If stranger testing has happened by December 4, update the second line with what actually happened.

3-MINUTE VERSION · 2:20–2:35: same words.`);
}

pres.writeFile({ fileName: OUT }).then((f) => console.log("wrote", f));
