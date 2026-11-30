# Midweek update: draft for Discord

Updated November 30, 2026 (evening) for the update due Wednesday, December 2, 5:00 p.m. EST, in the sprint Discord's show-your-work channel. Not posted. Recheck every line against the repository on the day you post.

## Post (ready to paste)

**Our Table** (Parth + Alfonssette)

Two people sit side by side at a table screen, each tell a meal memory, then tell each other what stayed with them; the table draws one shared plate from the memories, adds a separate layer from the listening, and they name it by hand on a physical card.

**Works now (local)**
- A typed live encounter has run end to end: two people type their turns, Claude (Haiku 5.5, picked for low cost) draws one shared plate from their words and writes the listening layer. In our first run the plate took about 45 seconds and the whole encounter cost about one cent.
- A stored sample encounter covering the full flow, including card naming and exploring one earlier plate.
- After naming, the table finds MoMA collection works whose titles name the plate's foods, e.g. Brancusi's *Fish* and Warhol's *Campbell's Soup Can (Tomato)*.

**Plan:** one stable MVP first, then features. It's a website shown full-screen on the display that serves as the table. Each person gets their own headphones and microphone.

**Pending:** speech input (turns are typed for now), image generation, and any test on venue hardware.

**Exploring, after the MVP:** letting each seat choose a language, with live translation between the two people.

**Asks**
1. Display: model, size, horizontal or vertical, touch or not, and can we lay it flat as a table?
2. Power and USB ports at the table for two headsets, plus network (wired or Wi-Fi, any blocked ports).
3. A table for two people seated side by side.
4. Setup time in the theater, and the per-team presentation length.

## Confirm before posting

- [ ] Alfonssette has read and agreed to the post.
- [ ] The run figures still hold: the cost is recorded as $0.011 for three calls (commit `f98f308`); the 45-second plate time was reported, not recorded in the repo. Re-time it or drop the number.
- [ ] Local `main` commits after `e11a2d5` (Haiku switch, decisions) are not on GitHub yet. Push them before linking the repo.
- [ ] On Dec 2, update anything that changed: speech or image generation connected, headset models chosen, more encounters run.
- [ ] MoMA examples still return when rechecked; drop any that don't.
- [ ] Translation is still deferred, not built.
- [ ] Remove any asks the organizers or the guide expected late Dec 1 have already answered.
- [ ] Label any screenshots as sample or test content.
- [ ] Post in show-your-work by 5 p.m. EST.
