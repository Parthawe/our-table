# Midweek update: draft for Discord

Rewritten December 1, 2026 for the update due Wednesday, December 2, 5:00 p.m. EST, in the sprint Discord's show-your-work channel. Not posted. Parth posts it. Recheck every line against the repository on the day you post.

Sources: `planning/11-decisions-and-questions.md` (D13–D26), `handoffs/ten-point-plan.md`, `handoffs/hosted-live.md`, `design/studies/2026-12-01/plate-library/README.md`. Per D19, it keeps project details modest: no repository, hosted link or demo link.

## Post (ready to paste, about 240 words)

**Our Table** (Parth + Alfonssette)

Claude listens to two strangers and makes their connection visible. It is the third guest at the table.

The table is a touchscreen lying flat. Two people sit at one corner, each with a placemat and plate painted in front of them. They take turns:

1. What did you eat today, and where were you? (spoken, not recorded)
2. A meal that reminds you of someone.
3. Something good that happened recently. (spoken, not recorded; the dish is drawn meanwhile)
4. One detail from your partner's story that stayed with you, and why.
5. Name the dish together, by hand, on a paper card.

From the two meal memories, Claude Haiku 5.5 composes one dish that holds a food from each person. It is painted in a gouache style inside both plates, each turned to face its owner. When someone answers question 4, the rim of their plate paints in, and the detail they chose becomes a small drawn object. Pairs who choose to leave their plate add those objects to a tablecloth that builds up through the day. After naming, they can bring earlier pairs' dishes across the table.

**Tested:** full runs with typed turns and test memories. The dish comes back in about 3 to 5 seconds, down from about 40, and the listening layer in about 5.

**Not tested yet:** real strangers, the ViewSonic touchscreen lying flat, and the DJI clip-on mics. We plan to test all three before Thursday.

## Short version (2 lines)

**Our Table** (Parth + Alfonssette): two strangers at the corner of a flat touchscreen share meal memories, and Claude, the third guest, paints one dish from both inside their plates. What each noticed about the other paints their plate's rim and leaves a small object on a tablecloth that fills through the day; it runs on test memories, and real strangers and the venue hardware come next.

## Suggested images

1. `design/studies/2026-12-01/plate-library/forms.png`: the 17 drawn food forms Claude composes from. Caption: "The food forms Claude picks from. Labels stay in each person's own words."
2. `design/studies/2026-12-01/plate-library/before-after.png`: the old plate (46 s) beside three plates from the new library (about 3.6 s each). Caption: "Same memories, before and after. Test memories, no visitor's words."
3. Screenshot to capture (not yet taken): `/table-mode` in corner seating after the dish is ready, showing both placemats, the dish in both plates and one painted rim. Use the stored sample or test memories only, and label it "test content".
4. Screenshot to capture (not yet taken): the open table after naming, with the tablecloth objects and earlier dishes in their lines. Same labeling.

No screenshots were captured for this draft. The local dev server reads the real environment file, and there is no mocked-data mode for `/table-mode` yet, so capturing would risk paid calls. If the demo-replay work lands a replay mode, capture 3 and 4 from it and save them under `output/midweek/` (git-ignored).

## Confirm before posting

- [ ] Alfonssette has read and agreed to the post (D19).
- [ ] Timings still match the repository: dish 3 to 5 s and listening layer about 5 s from real runs (D22, ten-point plan); old method 37 to 46 s. Re-time if the code changed.
- [ ] Question wording still matches the app (`web/src/components/live-encounter.tsx`).
- [ ] Update "Not tested yet" if the ViewSonic, the DJI mics or a stranger test happened before you post. Speech input (browser speech, D21) is built but has not been tested at the table; mention it only once it has.
- [ ] The rim paints in when a person answers question 4; its motif is fixed per seat (cobalt flowers left, yellow olive band right) and does not depend on their words. The drawn object is what carries the chosen detail. Keep the post consistent with that.
- [ ] Label any screenshot as test content.
- [ ] Decide whether to add asks. The earlier draft asked about the display, power, network and the table; the team has since bought the ViewSonic (D17). Setup time in the theater is still unanswered.
- [ ] Post in show-your-work by 5 p.m. EST, December 2.
