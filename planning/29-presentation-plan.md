# Our Table: final presentation plan

November 30, 2026. Planning only. This file is the source for building the December 4 deck. It does not create slides, record clips, submit anything, or authorize provider calls, publication, or messages to organizers.

Read with `planning/23-kickoff-decisions-and-next-steps.md` (presentation constraints), `planning/02-thesis.md`, `handoffs/claude-continuation.md` (fish/Maggi walkthrough, sprint delivery), `handoffs/live-mode-status.md` on local `main`, and storyboard 15.

## Fixed constraints

- Final materials due **Friday December 4, 1 p.m. EST**. Presentations 3–4:30 p.m.
- A slide deck on the theater screen is required. Maximum five minutes, possibly shorter. Our exact slot is unconfirmed; organizers give presentation guidance and order at 11:30 a.m. on December 4.
- Prompt: **Create Connections**.
- Rubric is guidance, not literal scores: concept/prompt interpretation, vision/innovation, creative use of technology, craft/execution, presentation/articulation.

## What exists on November 30

State the work from this list only. Update it if something changes before December 4, with evidence.

| Part | State | Where |
| --- | --- | --- |
| `/table` stored-sample encounter | Works. Replays stored paraphrases of our two stories with an authored SVG illustration. Microphone off. No capture, no generation. | `origin/main` and local `main` |
| Listening-layer toggle | Works. Hide/Show listening layer; the food illustration does not change. | `/table`, reveal step |
| Physical naming step | Works as a screen step that waits for the paper card. The screen does not read the card. | `/table`, naming step |
| Earlier plate | Works with one **fictional** soup/bread example, labeled as such. | `/table`, after naming |
| MoMA Collection matching | Works with network and the server-side MoMA token. Plain title matches on the plate's foods, labeled "No AI was used to choose them." Verified works include Jean Painlevé, *Fish in Profile*; Andy Warhol, *Heinz Tomato Ketchup Box [Prototype]*; Olalekan Jeyifous, *Made With Love: Noodles*. Results can vary between searches. | `/table` and `/live`, "Find this plate at MoMA" |
| `/live` typed mode | Built, never run. Claude composes the plate drawing after both meal memories and writes the listening layer after both responses. No Anthropic credit yet, so no Claude call has happened. | Commit `e11a2d5`, local `main` only (not pushed at time of writing) |
| Speech capture, image generation, translation, venue audio | Not connected. Translation and venue audio are being planned elsewhere. | n/a |
| Participant testing | None. | n/a |

## The argument

Our Table answers Create Connections with **two stages of connection**:

1. **Between the pair, through listening.** Two people sit side by side. Each tells a meal that reminds them of someone. Then each tells the other what stayed with them from the other's story.
2. **Beyond the pair, through earlier plates and MoMA's collection.** After they name their plate on a paper card, they can open an earlier plate and meet the two stories that made it, and find works in MoMA's collection that share a food with their plate.

The mechanism that makes listening visible is a **two-layer plate**:

- **Layer 1, food:** one image, made once from both meal memories.
- **Layer 2, listening:** the words, attribution, and drawn motif around the plate, chosen by what each listener noticed.

The same food image stays put. Listening changes only the words around it.

### What the listener changed, exactly

From the `/table` sample (`web/src/fixtures/public/fish-maggi.json`). All text is a paraphrase, not a recorded quotation.

| | Layer hidden | Layer shown |
| --- | --- | --- |
| Food illustration | Fish, vegetable Maggi, coconut–tomato sauce | Identical. No pixel changes. |
| Beside the fish | Nothing | "He kept his wish to cook alive." · Left seat's story · Noticed by the right seat |
| Beside the noodles | Nothing | "Her care stayed with you." · Right seat's story · Noticed by the left seat |
| Drawn motif | None | Cooking pan, captioned "Authored cooking association" |
| Note on Crisp fish | Source story only | Adds "B noticed the father's continuing culinary ambition in the meals he made for his family." marked Interpretation |

In stage terms: Parth (right seat) noticed that Alfonssette's father kept cooking for his family after choosing a business career. Alfonssette (left seat) noticed how his mother's care stayed with Parth. The plate did not change. What each person heard is now on the table.

## Demo strategy

**Principle:** the deck must stand alone. Every slide carries a still or embedded clip that tells the story with the app closed. A live app is a bonus shown only where it cannot fail visibly.

### Live, recorded, or still

| Part | Plan | Why |
| --- | --- | --- |
| `/table` walkthrough, warm-up through reveal | **Recorded clip**, labeled "Recorded walkthrough · stored sample · no live capture or generation" | Clicking through eight steps live wastes the slot. A recording compresses time honestly when labeled. |
| Layer toggle (hidden ↔ shown) | **Live on `/table` if a laptop can drive the theater screen; otherwise a 6-second looping clip.** | Runs locally with no network and no Claude call. It is the core argument and it is real. |
| Physical naming | **Real paper card and pen held on stage** plus a still of the naming step | The card is a physical component the kickoff allows. |
| Earlier plate | **Still** of the overview and "How this plate began", fictional label visible | One frame says it. |
| MoMA matching | **Still or 10-second clip as primary.** Live only in the 5-minute version, only if the network and token check passes that morning. | Needs network and the MoMA API. Results vary between searches, so a rehearsed live click can show different works. |
| `/live` with Claude | **Not shown live.** Show a recorded, labeled clip only if a typed run completes before December 4 and its cost and timing are logged in the ledger. | Never run. Depends on credit, network, and model latency. |
| Storyboard 15 | **Still, labeled "Concept storyboard"** | Explains the intended spoken version. It is not a screenshot. |

### Backup per slide

If the network, Claude, the app, or the laptop connection fails, switch to the still or clip already in the slide. Do not troubleshoot on stage.

| Slide (5-min numbering) | Primary | If network fails | If Claude fails | If laptop or app fails |
| --- | --- | --- | --- | --- |
| 1 Title | Storyboard 15 crop | No dependency | No dependency | No dependency |
| 2 Two connections | Diagram | No dependency | No dependency | No dependency |
| 3 Meal memories | Clip V1 part 1 | Embedded clip; no dependency | Not used | Stills S2, S3 |
| 4 Listening | Clip V1 part 2 | Embedded clip | Not used | Stills S4, S5 |
| 5 Same plate, two layers | Live toggle | Local app needs no network | Not used | Clip V2, then stills S6/S7 side by side |
| 6 What the listener changed | Table built in the deck | No dependency | Not used | No dependency |
| 7 Name it by hand | Paper card + still S8 | No dependency | Not used | Card alone |
| 8 Earlier plate | Stills S9, S10 | No dependency | Not used | No dependency |
| 9 MoMA | Live shelf, or still S11 | Still S11/S12 | Title matches don't use Claude; if the Claude-pick path is on and fails, the app falls back to title matches | Still S11/S12 |
| 10 How Claude is used | Diagram; optional clip V4 | No dependency | Version A of the script (built, not run) | No dependency |
| 11 What's real, limitation, close | Text + plate still | No dependency | No dependency | No dependency |

### Captures to make

Capture at the theater screen's aspect ratio once known; 16:9 at 1920×1080 until then. Use the same browser window size for every `/table` capture so the layer stills align. Hide the URL bar and bookmarks. Reset the sample before each run. Keep the "Microphone off · Stored sample replay" status line visible in at least S1 and S6.

| ID | Kind | Route and step | What must be visible |
| --- | --- | --- | --- |
| S1 | Still | `/table`, warm-up | Two empty settings, "What did you eat today?", "This warm-up is unrecorded." |
| S2 | Still | `/table`, Meal A after Show sample turn | Fish memory paraphrase, "Left seat's turn · sample paraphrase" |
| S3 | Still | `/table`, Meal B after Show sample turn | Maggi memory paraphrase |
| S4 | Still | `/table`, Listening A after Show sample turn | "A noticed how that care stayed with B." and "Tell your partner." |
| S5 | Still | `/table`, Listening B after Show sample turn | "B noticed how the father's wish to cook stayed alive in family life." and the line "One authored food illustration is fixed for this replay" |
| S6 | Still | `/table`, reveal, **layer hidden** | Plate plus "The listening layer is hidden. The food illustration is unchanged." |
| S7 | Still | `/table`, reveal, **layer shown**, identical crop to S6 | Both traces with seat attribution, pan motif and caption |
| S7b | Still | `/table`, reveal, Crisp fish note open | Source story, what the partner noticed, Interpretation line |
| S8 | Still | `/table`, naming | "Write it together on the paper card." |
| S8p | Photo | Physical card on the table edge, December 3 | Both our hands, card and pen. Label "Staged by the team." |
| S9 | Still | `/table`, Explore an earlier plate, overview | Soup/bread plate, "Fictional earlier-pair example" |
| S10 | Still | `/table`, Meet the two stories | "How this plate began", both origins, fictional label |
| S11 | Still | `/table`, Find this plate at MoMA, shelf | Thumbnails, "Plain title matches … No AI was used to choose them." |
| S12 | Still | `/table`, MoMA, one work's note open | Title, artist, "This is a title match only…", "See it on moma.org" |
| V1 | Clip, ~50 s, silent | `/table`, warm-up through reveal | Continuous screen recording, sped up between clicks; burned-in label "Recorded walkthrough · stored sample · no live capture or generation" |
| V2 | Clip, 6 s loop | `/table`, reveal | Hide/Show listening layer toggled twice, fixed crop |
| V3 | Clip, 10 s | `/table`, after naming, MoMA shelf | Open shelf, open one note, close |
| V4 | Clip, optional | `/live`, typed run | Only if a real run completes and is logged. Label with the date, "typed input", and "Claude-composed drawing". |

Before using any still: check that no key, token, `.env.local` contents, network panel, or personal notification appears on screen.

**Question:** whether MoMA collection thumbnails may appear in the deck and in organizer-hosted materials. Until answered, show them inside our app's frame with title, artist, and moma.org link, and keep a version of slide 9 without thumbnails.

## Five-minute version

Speakers are a proposal: **P** = Parth, **A** = Alfonssette. Each tells their own memory. Timings assume about 140 words a minute with room for clicks; total 290 seconds, 10 seconds spare.

### 1. Our Table · 0:00–0:20 (20 s)

On screen: storyboard 15 crop of the full plate with both traces, labeled "Concept storyboard". Title "Our Table". Names. "Create Connections".

**P:** "This is Our Table. Two people sit side by side at a screen that is also a table. They each tell the other about a meal that reminds them of someone. Then they tell each other what they heard."

### 2. Two connections · 0:20–0:40 (20 s)

On screen: two-stage diagram. Stage 1: left seat ↔ right seat, "through listening". Stage 2: our plate → an earlier plate, MoMA's collection, "after naming".

**A:** "We read the prompt as two connections. First, between the two people at the table, through listening. Second, beyond them: to people who sat there before, and to MoMA's collection."

### 3. Two meal memories · 0:40–1:10 (30 s)

On screen: clip V1 first half (warm-up, Meal A, Meal B), with its recorded-sample label. Prompt text large: "What's a meal that reminds you of someone?"

**A:** "Here is our own pair. My memory is my father's fried fish with coconut–tomato sauce. He went into business, but he wanted to be a chef, and he kept cooking for us."

**P:** "Mine is my mother's vegetable Maggi. Some people would never add vegetables. For her, it was how she fed me well."

### 4. What stayed with you · 1:10–1:40 (30 s)

On screen: clip V1 second half (Listening A and B). Prompt text large: "What's one detail from their story that stayed with you? And why that one?"

**P:** "Then each of us answers a second question, out loud, to the other person. I said what stayed with me was that her father kept his wish to cook alive at home."

**A:** "And what stayed with me was how his mother's care is still with him. Those answers are the part we care about."

### 5. Same plate, two layers · 1:40–2:25 (45 s)

On screen: live `/table` reveal, or clip V2. Hidden, then shown, then hidden. Caption: "Layer 1: one food image, from both meal memories. Layer 2: words and drawing, from listening."

**P:** "The table makes one plate from both memories: vegetable Maggi, crisp fish, coconut–tomato sauce. That image is made once and never changes."

*(Toggle layer on.)*

**A:** "This is the second layer. It comes only from what we said about each other's stories. Watch the plate."

*(Toggle off, then on.)*

**P:** "The food stays the same. The words around it change, because of what each of us heard."

### 6. What the listener changed · 2:25–2:50 (25 s)

On screen: the hidden/shown table from "What the listener changed, exactly", simplified to three rows: Food (unchanged) · Beside the fish: "He kept his wish to cook alive." noticed by Parth · Beside the noodles: "Her care stayed with you." noticed by Alfonssette.

**A:** "Here is everything listening changed. Two phrases, each placed beside the food it came from, each credited to the person who noticed it, and one small drawing. Nothing in the food. The plate shows what each of us heard."

### 7. Name it by hand · 2:50–3:05 (15 s)

On screen: still S8 with photo S8p. Hold up the real card.

**P:** "Then they name it together, on a paper card, with a pen. The screen waits. It doesn't read the card. The handwriting stays theirs."

### 8. An earlier plate · 3:05–3:30 (25 s)

On screen: S9 and S10, "Fictional earlier-pair example" visible.

**A:** "After naming, the table opens outward. You can choose an earlier plate and meet the two stories that made it. A grandfather's Sunday soup and a sister's bread after school. This one is a fictional example we wrote; no visitor stories are stored."

### 9. Our plate at MoMA · 3:30–4:00 (30 s)

On screen: live shelf, or S11 then S12. Caption: "Plain title matches from the MoMA Collection API."

**P:** "Then the plate reaches MoMA's collection. The table searches collection titles for the foods on your plate. For ours it found Jean Painlevé's *Fish in Profile*, and Olalekan Jeyifous's *Made With Love: Noodles*. Each one links to moma.org. The table says plainly that these are title matches, nothing more."

If the live shelf shows different works, name what is on screen instead of the two above.

### 10. How Claude is used · 4:00–4:25 (25 s)

On screen: three boxes. "Meal memories → one plate (Claude)". "Listening → words around it (Claude)". "Rules: every food must quote the speaker's words; quotes that don't match are relabeled paraphrase; spending capped." Label: "Built · first live run pending" (or the V4 label if a run happened).

**A, Version A (no Claude run by December 4):** "We've built a typed version where Claude does both jobs. It can only use foods the speaker actually said. If it calls something a quote and the words don't match, the table relabels it. That version hasn't run yet, so today you're seeing our stored sample."

**A, Version B (only if a logged typed run exists):** "We've run a typed version where Claude does both jobs. It can only use foods the speaker actually said, and if it calls something a quote and the words don't match, the table relabels it. This clip is that run, typed, not spoken."

### 11. What's real · 4:25–4:50 (25 s)

On screen: plate still S7. Two short lists: "Working: the sample table, both layers, naming, earlier plate, MoMA matching." "Not yet: speech, generated images, anyone outside our team at the table."

**P:** "What works today is everything you saw in the sample. The limitation: no one outside our team has sat at this table yet, and it doesn't listen through a microphone yet."

**A:** "Our Table doesn't make the connection for people. It gives them a plate that shows they listened."

## Three-minute version

Same deck order with slides merged. Total 175 seconds, 5 seconds spare. Use this if the slot is three or four minutes.

### 1. Our Table · 0:00–0:20 (20 s)

On screen: storyboard 15 crop, labeled "Concept storyboard"; title, names, prompt; small two-stage diagram.

**P:** "Our Table. Two people sit side by side, tell each other a meal that reminds them of someone, and then say what they heard. That's the first connection. Earlier plates and MoMA's collection are the second."

### 2. Two memories, two answers · 0:20–1:00 (40 s)

On screen: clip V1, full, with its label.

**A:** "Our pair: my father's fried fish with coconut–tomato sauce. He went into business but kept cooking for us."

**P:** "My mother's vegetable Maggi, how she fed me well. Then each of us told the other what stayed with us."

**A:** "I said his mother's care is still with him."

**P:** "I said her father kept his wish to cook alive."

### 3. Same plate, two layers · 1:00–1:40 (40 s)

On screen: live toggle or clip V2; then the three-row "what changed" table.

**A:** "The table makes one food image from both memories. It never changes."

*(Toggle on.)*

**P:** "This layer comes only from listening. 'He kept his wish to cook alive' sits by the fish and credits me. 'Her care stayed with you' sits by the noodles and credits her. Same food. Different words, because of what we heard."

### 4. Name it, then look outward · 1:40–2:05 (25 s)

On screen: S8 with the card held up, then S10.

**A:** "They name the plate on a paper card. Then the table opens to an earlier plate and the two stories behind it. This one is a fictional example we wrote."

### 5. Our plate at MoMA · 2:05–2:30 (25 s)

On screen: S11, or S12 for one work.

**P:** "And to MoMA's collection. The table searches titles for the foods on your plate. For ours: Jean Painlevé's *Fish in Profile*, and *Made With Love: Noodles* by Olalekan Jeyifous. Plain title matches, labeled that way."

### 6. What's real · 2:30–2:55 (25 s)

On screen: S7 and the working / not-yet lists.

**A:** "Everything you saw runs today as a sample of our own stories. The limitation: nobody outside our team has used it, and it doesn't listen through a microphone yet. Claude's typed version is built; its first run is next."

**P:** "Our Table gives two people a plate that shows they listened."

Replace A's third sentence with the slide 10 Version B wording if a logged run exists.

### If the slot is two minutes

Use slides 1, 3, and 6 of the three-minute version (about 85 seconds) and show one MoMA still during slide 6 without narration.

## Honest-claims check

Do not say these unless they are true by December 4 and there is evidence in the repo:

- "The table listens to you", "it transcribes what you say", or any wording implying live speech.
- "Claude generated this plate", "AI-generated image", or calling the sample illustration generated. It is authored SVG.
- "Claude composed / wrote this" about the `/table` sample. Only about a logged `/live` run.
- "We tested it with people", "visitors felt…", "participants recognized…". No testing has happened.
- "It brings people closer" or "it builds intimacy" as a result. It is a hypothesis.
- "Claude picked these MoMA works." On `/table` they are title matches with no AI selection.
- "These are real visitors' plates." The earlier plate is fictional.
- "Quotes" for the sample traces. They are paraphrases.
- "A six-minute experience" or "25 cents a pair" as measured. Both are planning targets.
- Anything about translation, per-seat language, noise handling, touch tables, QR keepsakes, or installation readiness.
- Calling storyboard images screenshots or the product.

**The one limitation to state on stage:** no one outside our team has sat at this table yet, and it does not listen through a microphone yet. What runs today is our own two stories as a stored sample.

## Rubric map

| Criterion | Where |
| --- | --- |
| Concept / prompt interpretation | 5-min slide 2 (two connections) · 3-min slide 1 |
| Vision / innovation | 5-min slides 5–6 (listening as a separate layer over a fixed plate) · 3-min slide 3 |
| Creative use of technology | 5-min slides 9–10 (MoMA collection, Claude's grounding rules) · 3-min slides 5–6 |
| Craft / execution | 5-min slides 5, 7, 11 (working toggle, physical card, honest scope) · 3-min slides 3, 6 |
| Presentation / articulation | Whole talk: one example pair throughout, the toggle as the single demonstration, a stated limitation |

## Rehearsal checklist, December 4 morning

Before 10 a.m.:

- [ ] Confirm which build is on the demo laptop (`git log -1` in the checkout) and that it includes MoMA matching.
- [ ] Start `/table` locally, reset the sample, step to the reveal, confirm Hide/Show listening layer works and the plate doesn't move.
- [ ] One MoMA check on the venue network. If it fails or is slow, use S11/S12 and remove live MoMA from the plan for the day.
- [ ] Do not make a Claude call during rehearsal unless separately decided and within the ledger cap.
- [ ] Open the deck from the exported file you will submit, not from the editor, and check that clips play and Caveat renders (embedded font or PDF export).
- [ ] Check every concept image still carries "Concept storyboard".
- [ ] Check stills for keys, tokens, URL bars, and notifications.
- [ ] Paper card and pen in the bag.
- [ ] Two timed run-throughs of each version, aloud, with a phone timer. Cut words, not speed, if over.
- [ ] Decide who clicks and the handover phrase for each slide.

At 11:30 guidance:

- [ ] Write down our exact slot length and order. Choose the 5-, 3-, or 2-minute version on the spot.
- [ ] Ask whether we can connect a laptop to the theater screen. If not, the deck runs alone and the toggle is clip V2.
- [ ] Ask about theater audio. The clips are silent, so this matters only if that changes.

1–2 p.m. prep:

- [ ] One final run-through in the chosen version.
- [ ] Laptop on power, notifications off, sleep disabled, `/table` open at the reveal step in a second window.

## Submission checklist, 1 p.m. cutoff

Open questions for organizers (the 11:30 guidance may answer them):

- **Question:** required file format (PDF, PPTX, Keynote, Google Slides link)?
- **Question:** delivery route (upload form, Discord, email, shared drive)?
- **Question:** may clips be embedded, and is there a size limit, or should they be separate files?
- **Question:** will our deck run from an organizer machine or from our laptop?
- **Question:** may MoMA collection thumbnails appear in submitted and later-displayed materials?

Before submitting:

- [ ] Set an internal cutoff of 12:15 p.m.
- [ ] Final deck exported in the required format, plus a PDF copy.
- [ ] Clips V1–V3 (and V4 if used) as MP4 files, labels burned in.
- [ ] Every concept image labeled; every sample frame shows its sample label; the earlier plate shows "Fictional".
- [ ] MoMA works credited by artist, title, and moma.org link.
- [ ] No participant data, transcripts, keys, tokens, or `.env` contents in any file.
- [ ] Spoken script re-read against the honest-claims check.
- [ ] Parth or Alfonssette submits. Submission is their action; this plan doesn't authorize anyone else to send it.

## Not decided here

- Final slide visual design and palette. Apply the project's design guidance when building the deck.
- Whether to run `/live` before December 4. That depends on Anthropic credit and a separate decision.
- The name we write on our own card. Don't invent one for the slides; use the card we actually write on December 3.
