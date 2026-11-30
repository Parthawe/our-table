# Midweek update: draft for Discord

Rewritten November 30, 2026 for the update due Wednesday, December 2, 5:00 p.m. EST, in the sprint Discord's show-your-work channel. Not posted. Replaces the November 29 draft, which predated the working code. Recheck every line against the repository on the day you post.

## Post (ready to paste)

**Our Table** (Parth + Alfonssette)

Two people sit side by side at a table screen, each tell a meal memory, then tell each other what stayed with them; the table draws one shared plate from the memories, adds a separate layer from the listening, and they name it by hand on a physical card.

**Works now (local)**
- A complete sample encounter from stored content: warm-up, two meal memories, two listening responses, one plate with its listening layer, card naming, and one earlier plate to explore.
- After naming, the table finds MoMA collection works whose titles name the plate's foods. Checked against the live Collection API, e.g. Brancusi's *Fish* and Warhol's *Campbell's Soup Can (Tomato)*.
- A typed live mode where Claude composes the plate drawing and listening layer under a fixed spending cap. Built, not yet run.

**Pending**
- Claude API credit, so the live mode can run for the first time.
- Speech input (Deepgram) and image generation (Black Forest Labs): accounts in progress, not connected.
- No venue hardware tested yet.

**Exploring:** letting each seat choose a language, with live translation between the two people.

**Asks**
1. Display: model, size, horizontal or vertical, touch or not, and can we mount it flat as a table?
2. Will the theater be loud? We'd like two dedicated microphones (headset or directional), one per seat.
3. Power and network at the table: outlets, wired or Wi-Fi, any blocked ports.
4. A table for two people seated side by side.
5. Setup time in the theater, and the per-team presentation length.

## Confirm before posting

- [ ] Alfonssette has read and agreed to the post, including the credit line.
- [ ] The `/live` and MoMA matching commit (`e11a2d5`) is on local `main` but not yet pushed to GitHub. Push it, or leave it out of anything you link.
- [ ] Status is still accurate on Dec 2: has Claude credit been added, has `/live` run, has Deepgram or BFL been connected? Update "built, not yet run" and the Pending list.
- [ ] MoMA examples still return when rechecked; drop any that don't.
- [ ] Translation is still under study, not adopted or built.
- [ ] Display, microphones, power, network, table, setup time, and slot length still unanswered by organizers or the guide expected late Dec 1. Remove any already answered.
- [ ] No screenshots or recordings attached unless labeled as sample content.
- [ ] Discord access is active and you are posting in show-your-work, by 5 p.m. EST.
