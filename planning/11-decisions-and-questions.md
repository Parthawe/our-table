# Decisions and questions

Adopted November 28, 2026: reduced sprint scope, two-layer plate, and physical handwritten naming. Planning only; no implementation authorized.

## Adopted decisions

| ID | Decision |
| --- | --- |
| D01 | Side-by-side seating; horizontal screen-table preferred, actual hardware unconfirmed. |
| D02 | No camera or participant-name registration. Food-today warm-up and introductions unrecorded. |
| D03 | Record meal memories and listening responses only; explicit Done controls; stop after listening. |
| D04 | One food image starts after both meal stories. No individual meal previews or automatic dish variants. |
| D05 | Listening changes a separately rendered story layer: selected phrases, source attribution, explanations, and grounded drawn motifs. |
| D06 | Name the shared plate on a physical card using a pen. No digital handwriting implementation. |
| D07 | One complete encounter plus optional discovery of one earlier contribution is the first-demo target. |
| D08 | Earlier dishes appear only after naming; both source stories open in one note beside the selected plate. |
| D09 | One note at a time. Personal origin first; optional sourced history replaces the same note area. |
| D10 | QR result access is secondary. Digital transcription of the physical title is undecided. |
| D11 | Use a small archive of genuine consented test encounters; clearly label all fictional examples. |
| D12 | Planning only. Adopting this plan does not authorize implementation, deployment, purchases, reminders, or sending email. (Superseded for the local app by the November 30 implementation authorization.) |
| D13 | November 30: build one stable, working MVP first; add features on top only after it works. New ideas default to "later / December 3". |
| D14 | November 30 (revised the same evening): each participant wears a clip-on microphone from a DJI Mic 2 kit (two transmitters, one USB-C receiver into the Mac), so the website can receive each voice separately. Headphones were dropped: the pair talks face to face, and on-screen captions help if the room is loud. Alfonssette is buying the kit to return later. |
| D15 | November 30: the installation is a website shown full-screen on the display that serves as the table. |
| D17 | November 30: the table display is a ViewSonic TD2465 24-inch touchscreen, bought by Alfonssette for testing on December 1. |
| D18 | November 30: Parth wants a "corner" seating mode for the live table: the two people sit at a table corner, one on each adjacent edge, each with their dish on their own side. On phones, the two dishes stack vertically, and a phone can still enter the live mode. |
| D19 | November 30: keep project details private for now (Alfonssette's request). Don't publish descriptions, links, or a public demo without both agreeing. |
| D20 | December 1: the touchscreen lies flat and is the tabletop (Parth). Each seat's plate, fork and spoon, and the candle, stay at fixed positions from the warm-up to the end of an encounter. Questions, the shared plate, MoMA and earlier plates appear in the space between and scroll on their own. |
| D21 | December 1: the real-time version gets a web link on Render's free tier (Parth chose a free cloud host; still no Vercel). It runs behind a passcode, saves no plates, and listens with the browser's own speech recognition (free; Chrome sends audio to Google). GitHub Pages stays the stored sample. The in-app ledger resets when Render restarts, so the Anthropic workspace spend limit is the real cap. See `handoffs/hosted-live.md`. |
| D22 | December 1: plates are drawn from an authored library of 17 embroidered food forms (`web/src/server/food-art.ts`). Claude picks form, colours, position and size for each food instead of writing SVG paths. In real runs this cut a plate from 37–46 s to 3–5 s and its cost by about 10× (effort high → low), with clearer drawings. Labels stay in each person's exact words; unfamiliar foods are drawn with the closest form. |
| D23 | December 1: Alfonssette's visual references adopted. Tablecloth: ambientCG Fabric019 (CC0), used directly. Everything else is original gouache, coloured-pencil and marker drawing made after her Pinterest references, not copies of them: scalloped cream placemat with a wavy rose border, a block-printed linen napkin tied with a cord, fork left, knife and spoon right, a cream plate whose rim paints in when that person answers the second question (left: cobalt folk flowers and a vine; right: a yellow band with blue olives). The shared food plate is painted in the same style. Reference files stay local in `output/references-2026-12-01/` (git-ignored). |
| D24 | December 1: adopted the team's question set and "10 in every category" plan (see `handoffs/ten-point-plan.md`). Q3 (something good that happened recently) is a new spoken exchange between the meal memories and the listening turns, not recorded; the plate is drawn during it. The warm-up stays unrecorded. Each listener's chosen detail becomes one drawn object, and pairs who leave their plate add their objects to a tablecloth that builds up through the day. |
| D25 | December 1: corner seating is the table's default (Parth). The screen lies flat at a table corner: the left seat along the left edge facing east, the other along the bottom edge facing north. Each seat's panel is its placemat, holding that person's setting, question, words, notes and buttons. When the dish is ready it is painted inside both plates, each turned to its own person; there is no separate serving plate. Side-by-side stays one tap away. |
| D26 | December 1: after naming, in corner seating, earlier pairs' dishes rest on the open table in four or five lines running from the top-right corner towards the bottom-left (Parth). Tapping a dish slides it down to the corner where the two mats meet and enlarges it with its foods named; several (up to four) can be brought over at once, and tapping again sends one back. At most 15 are shown. |
| D27 | December 1: food is painted in gouache and coloured pencil after the moodboard's style references (`references/visual-moodboard/`, kept local and git-ignored). Mottled brush tone inside each shape, edges in a darker shade of the food's own colour, continuous pencil strokes for texture (no dashed stitches). One shared painter draws the dish in both plates, the side-by-side plate and earlier dishes. |
| D28 | December 1: white and green, and each corner seat built round its plate (Parth). The cloth is the CC0 knit washed nearly white; mats are white with a green line; buttons and headings are green. Each seat is napkin and fork, a large plate, and knife and spoon. The question, the words and the button sit inside the plate, in the shortest wording that still asks the question, and scale with the plate. After the reveal the dish fills the plate and the next button sits on its rim. Consent copy, notes and the save question go in a small side area on the mat. |
| D29 | December 1: a still table (Parth). Table mode is always corner seating, with no seating toggle. Each seat's place setting keeps one size and position for the whole encounter, the side area beside it is always reserved, and the page fills the screen without ever scrolling (focus moves without scrolling). Only what's inside the plate changes. The home page offers only the table and its sample at the table; /live, /table, /plate/demo and /operator stay for the team but are no longer offered. |
| D30 | December 1: lean table and keepsakes (Parth). Table text is the question, the person's words, the buttons and one short consent line; status sentences, captions, the listening-layer toggle and operator details are gone, and the side area shows one thing at a time. The old /live, /table and /plate/demo pages are removed. When both agree to save, the dish is saved as an image and a QR code lets each person keep it on their phone (same Wi-Fi; image only, no words). A spoken turn always shows Done. Drawings are looser and set slightly askew so the table feels hand-made. |
| D31 | December 1: each corner mat is the setting on the far side and a text band on the near side (Parth). The plate holds only the question and the one button that moves on (Continue, Begin, Done, We've both shared, See our plate, Name our plate, We've named it, the save choice, Start again, Clear the table). The band along the person's edge holds their words and notes on the left and is reserved for translation on the right. Ended and incomplete encounters always offer Start again. Food paint is opaque, with a soft shadow on the plate. |
| D32 | December 1: a clean table (Parth's mockup, `output/mockups/`). No placemat cards: each setting sits straight on the cloth, its plate about 414 px, with the person's words right after the spoon. The text band and its reserved translation half are dropped. Earlier pairs' cloth objects are hidden in corner seating; earlier pairs appear as dishes in the open area. |
| D33 | December 1: every shared step (Continue, Begin, We've both shared, See our plate, Name our plate, We've named it, saving, Start again, Clear the table) needs a tap from each person (Parth). Either person's 'Keep it just for us' keeps the plate private. |
| D34 | December 1: Parth's clean-table mockups and his answers to the experience review (Parth). There is no candle; D20's fixed candle is dropped (removed in #33). Earlier dishes rest in a staggered grid on the open table, and tapping one shows its foods as a label on that dish; D26's slide-to-the-corner, enlarge and up-to-four behaviour is dropped (#35). Earlier dishes appear only after the save choice, whether the pair agrees or keeps the plate private, never while "Leave your plate on the table?" is open. Finish is dropped: once the save choice is made, Clear the table sits in the plate straight away, and it needs a tap from each person (D33). |
| D35 | December 1: real museum rims (Parth, from Alfonssette's public-domain repository sheet). Every plate on the table wears the decorated border of a real public-domain plate: an Index of American Design painting from the National Gallery of Art (1943.8.7221) and three Met plates (13.206.3, 17.99, 29.100.310). Only each plate's own border is shown, so no motif from its middle is cut. The two seats get two different borders per encounter, which fade in when that person answers the fourth question; earlier pairs' plates cycle through the same four. The keepsake image keeps the border. Credits are in `web/public/rims/README.md`. |
| D36 | December 1: motion and placement (Parth). Things on the table (the dish, the rims) only fade in; they never slide, turn, grow or sweep. Words and controls get small cues: buttons give under a finger, a shared step's tapped button breathes while the other seat's rings, each new question writes itself on and its button rises in, and words after the spoon fade in. Once the dish is in the plate, the plate shows only the dish: its buttons sit with the person's words after the spoon, and an opened earlier dish names its foods below the plate. The save step shows one heading. All motion is off under reduced motion. |
| D37 | December 1: storyboard V2, "All five questions, start to finish" (Parth). The table is face to face: A at the top (their half turned to face them), B at the bottom, each with a triangle napkin, fork, knife, glass and a plate in their colour (A orange, B blue). A pile of post-it notes on each plate replaces every button until the naming: one question per note, no numbers, the first note teaches the slide, and the next comes only when both have slid theirs. A plate glows while its person speaks; with the microphone on, a spoken question's note slides only after both have been heard, and Page Down or the right arrow moves both on. Q2 and Q4 are transcribed and each phrase goes to the louder seat; the dish is composed after Q4 with what stayed with each listener. The plates slide together into one, the pair name it on two on-screen keyboards (one shared name, letters in each writer's colour), and the finished plate shows the name, each person's foods, the matched MoMA work and a credits page. Both sliding the last note keeps the plate. Corner seating stays at `/table-mode?layout=corner` as a fallback. Live captions and translation are not built yet. See `handoffs/storyboard-v2-plan.md`. |
| D16 | November 30: Claude calls use Claude Haiku 5.5 for the pilot to keep cost low (Sonnet 5.5 was the original pick). Deepgram is skipped for now; typed turns stand in for speech. |

## Deferred

Real-time spoken translation (Alfonssette's proposal, studied in [28-language-and-translation.md](28-language-and-translation.md)) is deferred until the MVP is stable; existing real-time translation tools may be evaluated then. The "table fills with colour as answers arrive" staging and conversation objects stitched onto the cloth are design directions to try once the MVP works (reference: an embroidered linen tablecloth Alfonssette shared on November 30).

Extra mandatory reflection or delay questions, restaurant/maps, public voice clips, generated 3D, multiple image variants, decorative QR engineering, digital handwriting, and general historical research for arbitrary foods. A verified food-history example can show the optional layer without coverage promises.

The transcript review/edit screen and opposite-seat arrangement remain superseded. Food-only output without a listening-driven story layer does not meet the adopted concept.

## Remaining product decisions

Choose actual illustration references and authored motif assets; decide accurate image hit regions; confirm the hardware; measure latency; agree exact timeout/retry/end controls; choose whether to transcribe the handwritten plate title into the digital result; finalize keepsake content and contribution approval; set retention and withdrawal; divide responsibilities and set a budget.

The adopted pacing direction is roughly six minutes for the core encounter, excluding optional browsing. It is not measured. The proposed delay presentation shows genuine story traces with honest status, but complete generation failure still prevents the intended finished-plate ending. Do not claim otherwise.

## Organizer facts

See [official guide review](17-organizer-guide-review.md). Kickoff November 30, 10–11 a.m. EST; midweek update December 2 at 5 p.m.; onsite December 3–4 at 4 West 54th Street; Friday submission during 12:15–1 p.m.; final presentations December 4, 3–4:30 p.m. Five rubric categories address concept, innovation, technology, craft, and articulation. No collection connection is required.

Parth sent questions November 27 at 5:27 p.m.; MoMA replied with the guide at 7:57 p.m. No new email was sent by the assistant.

Still ask about hardware/setup, public participation, presentation length per team, submission mechanism/exact cutoff, advance-work/proposal-change rules, general API credits, ownership/documentation terms, and artwork adaptation rights.

## Risks to resolve before implementation

| Risk | Required planning response |
| --- | --- |
| Hardware unavailable | Confirm a supported device or agree on an accurately labeled pointer-based alternative. |
| Image late or fails | Measure timing, test genuine-story waiting state, bound retries, and acknowledge incomplete failed runs. |
| Later listening contradicts food composition | Preserve revision evidence and define mismatch recovery; never claim an earlier image used later words. |
| Wrong note or previous session shown | Isolate session, contribution, image revision, selected ingredient, and archive selection. |
| Story feels generic or invented | Trace every selected fragment and interpretation to a supplied story or listening response. |
| Physical title absent from phone keepsake | Decide operator transcription versus an untitled digital result; no automatic digitization promise. |
| Private story becomes public | Separate capture, keeping, and public contribution; require approved fields and a withdrawal route. |

## Decision record

November 28, 2026: user adopted the reduced scope, two-layer plate, and physical handwritten naming from [the direction document](18-recommended-sprint-direction.md). This register replaces the earlier accumulated option lists. The evidence register and earlier concept assets preserve context. No implementation performed.

## Kickoff statements that update organizer unknowns

See [kickoff decision brief](23-kickoff-decisions-and-next-steps.md). Submission cutoff is stated as December 4 at 1 p.m.; deck required; presentation no more than five minutes and possibly shorter. Discord show-your-work is the stated midweek route. Written guide's /10 fields are superseded as a literal scoring assumption by the speaker's clarification that the rubric is guidance.

Organizers state creators retain IP and all teams' work will be displayed on moma.org. Record that statement without claiming full rights terms or visitor-story permission are settled. A high-tier subscription is promised, with exact offer still to verify; API credits are explicitly not offered, while possible subscription-associated benefits remain unconfirmed. Hardware specifics and public onsite participation remain unknown. The proposed three-minute deck-led presentation is a recommendation, not a team decision yet.
