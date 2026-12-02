# Midweek update: draft for Discord

Rewritten December 2, 2026, 3:20 p.m. EST, for the update due today at 5:00 p.m. EST in the sprint Discord's show-your-work channel. Not posted. Alfonssette agrees to it (D19), then Parth posts it. This replaces the December 1 draft, which described the corner table with placemats and paper naming cards.

Sources: `planning/11-decisions-and-questions.md` (D37–D39), `handoffs/storyboard-v2-plan.md`, the storyboard v3 commits (`2833e8e`, `b7bd603`), and the question text in `web/src/lib/facing-flow.ts`. Per D19 the post has no repository or demo link; an optional line with the public site is marked below.

## Post (ready to paste, about 250 words)

**Our Table** (Parth + Alfonssette)

Claude listens to two strangers and makes their connection visible. It is the third guest at the table.

The table is a touchscreen lying flat. Two people sit face to face, each with a place setting drawn by Alfonssette in coloured pencil: placemat, plate, napkin, cutlery and a cup. Each question is a note on their plate. They slide it away when they're ready, and the next one comes when both have.

1. What did you eat today, and where were you?
2. A meal that reminds you of someone? The person, the kitchen, the table.
3. Something good that happened to you recently, big or small?
4. One detail from their story that stayed with you, and why?
5. What would you name this dish? Name it together.

While each person talks, Claude Haiku 5.5 picks a few things they mention (never the food) and draws each one as a single pen line on the other person's side of the table. After the meal question it writes one line for both, such as "You both had someone who cooked," and both plates take on painted rims. After question 4, Claude composes one dish from the two meals, weighted by what each person said stayed with them, and paints it in a shared plate between them. The pair name it together on two on-screen keyboards, each letter in its writer's colour. The finished plate sits beside a work from MoMA's collection, and earlier pairs' plates circle the edge of the table.

**Tested:** full runs on the laptop with test memories, and an offline replay.

**Not tested yet:** real strangers, the ViewSonic lying flat, and the DJI clip-on mics. We test all three before Thursday.

Optional last line, only if both agree to share a link: "Watch a replay of a test encounter: https://parthawe.github.io/our-table/replay/"

## Short version (2 lines)

**Our Table** (Parth + Alfonssette): two strangers face each other across a flat touchscreen and share meal memories while Claude, the third guest, draws what they mention and composes one dish from both, which they name together. It runs on test memories; real strangers and the venue hardware come next.

## Images

Saved in the main checkout's `output/midweek/` (git-ignored, so they exist only on Parth's Mac). Captured December 2 at 3:10 p.m. from the public replay (https://parthawe.github.io/our-table/replay/, built from `main` at `d3664fd`), headless Chromium at 1920×1080. The replay plays authored fish and Maggi test memories with authored symbols, lines and dish; it made no API calls, so nothing in these images was produced by Claude during the capture. Each image shows the label "Replay of a test encounter". The earlier plates at the sides are samples, not visitors' plates.

Post these, in this order:

1. `03-shared-plate.png`: one dish in the shared plate between both settings, with each person's line facing them and drawn symbols at the sides. Caption: "One dish from two meal memories. Replay of a test encounter."
2. `01-cue-line.png`: after the meal question, one line for both: "You both had someone who cooked." The next question's note waits on each plate. Caption: "After the meal question, one line for both of them. Test content."
3. `04-naming-together.png`: naming on two keyboards, letters in each writer's colour. Caption: "They name it together, one letter at a time. Test content."
4. `05-named-plate-and-moma-work.png`: the named plate, its foods, and the matched MoMA work (Jean Painlevé, *Mouth of a Fish*, 1930). Caption: "The named plate beside a work from MoMA's collection. Test content."

Spare: `02-rims-and-symbols.png`: during question 4, painted rims on both plates and pen-line symbols on the table.

## Confirm before posting

- [ ] Alfonssette has read and agreed to the post (D19).
- [ ] Question wording matches `web/src/lib/facing-flow.ts` (checked against `d3664fd`).
- [ ] Speech: browser speech recognition is built and the table attributes each phrase to the louder seat, but it has not been tested with the DJI mics. The post says the mics are untested; keep it that way until they are.
- [ ] No timings are given: the December 1 figures (dish in 3 to 5 s) were measured on the corner table and haven't been re-measured on the face-to-face flow.
- [ ] Keep the "test content" captions; the images are an authored replay, not a real or Claude-drawn encounter.
- [ ] Update "Not tested yet" if a stranger pair, the ViewSonic or the mics are tried before posting.
- [ ] Decide on the optional replay link (D19, and the public-repository question in `handoffs/submission-checklist.md` item 12).
- [ ] Post in show-your-work by 5 p.m. EST, December 2.
