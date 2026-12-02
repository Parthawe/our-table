# Our Table: enhancement brief for Claude

Prepared December 1, 2026. This is a proposal and working handoff, not a record of adopted features.

Follow-up documents:

- [`claude-enhancement-recommendation.md`](claude-enhancement-recommendation.md): Claude's reconciliation of these suggestions with the current code, proposed work packages and outstanding decisions.
- [`combined-verification-2026-12-01.md`](combined-verification-2026-12-01.md): Codex's combined offline check of PRs #51–#55. The 144 tests, production build, contract checks and browser regressions passed together without a merge. Hardware and live-provider behavior remain unverified.

## Start here, Claude

Parth asked Codex to collect the improvements this experience could use and hand them to you. Read this file, inspect the current project, and help turn the strongest suggestions into a realistic plan for the sprint. Challenge weak ideas, identify things already implemented, and keep the encounter short.

The file you are reading lives at:

`/Users/parth/Documents/ChatGPT/Claude X MoMA/handoffs/claude-experience-enhancement-brief.md`

Shared project root:

`/Users/parth/Documents/ChatGPT/Claude X MoMA`

This handoff was saved locally without committing it. If you start in a separate worktree, read the absolute path above; do not assume the file exists in your branch.

Your first deliverable is a ranked implementation proposal: inspect the latest code and PRs, mark each item below as already present, partially present, missing, or intentionally excluded, then recommend the smallest useful next batch. Give each recommended item its user benefit, scope, dependencies, acceptance test, and likely impact on the December 4 presentation. Use qualitative effort estimates until you inspect the code. Do not turn the entire backlog into an automatic implementation queue.

Keep the current limits: no paid provider calls, activation, purchases, new external services, merges, deployment, account changes, public visitor stories, or messages to organizers. Do not read `.env.local` or actual visitor data. Preserve Parth's existing app work and open PRs. Work in your own checkout if implementation is subsequently assigned, with one coherent change per branch and PR. Parth decides what merges.

This handoff authorizes a planning/reconciliation pass. Its feature proposals are not adopted product decisions. Reply to Parth with the recommendation before expanding the experience.

## What we are making

Two people sit at a corner of a horizontal touchscreen. They share meal memories and respond to what they heard in each other's stories. Claude composes one shared food illustration from the memories. A separate listening layer reflects the details the participants chose. They name the dish together on a physical card, then can leave the plate for later pairs and keep an image on their phones.

The result should help each person recognize something their partner noticed. A beautiful dish alone does not demonstrate that they listened. The most useful test is whether either participant can point to a detail and explain how it came from the other person.

Current flow:

1. What did you eat today, and where? Spoken, unrecorded warm-up.
2. A meal that reminds you of someone. Each shares a memory; only these turns are captured. The listener is invited to ask one question afterward.
3. Something good that happened recently. Spoken, unrecorded exchange while the food is being composed.
4. What stayed with you from your partner's story, and why? Captured listening responses drive the story layer.
5. Reveal, explore, and name the dish together on paper. Saving is optional and requires both seats' agreement.

Check `planning/11-decisions-and-questions.md`, especially the newest decisions, before interpreting earlier concept documents. The corner layout, fixed settings, Caveat, physical naming, one food image, quiet table, museum borders and restrained motion are intentional. Questions, headings, and controls have changed location over time; use the current code rather than an old storyboard as implementation truth.

## Current engineering work: do not duplicate it

The local main checkout was at `63de887` when this handoff was prepared. The following PRs were open and unmerged when checked. Verify their status again before starting work.

| PR | Work already proposed | Validation already completed |
| --- | --- | --- |
| [#51](https://github.com/Parthawe/our-table/pull/51) | Export the museum border with the phone image; remove the crop that cut it off. One shared keepsake uses the right seat's border. | Full checks; fictional browser encounters at 390, 760 and 1920 px; exported border pixels compared with the rim image. |
| [#52](https://github.com/Parthawe/our-table/pull/52) | Durable contribution identity, safe save retry, cross-process locking and removal tombstones. | Full checks; lost response, fresh-process retry, concurrent first attempts, conflict and removal tests. |
| [#53](https://github.com/Parthawe/our-table/pull/53) | Validate saved records before client delivery or mutation. | Full checks; malformed records produce controlled errors and preserve the file. |
| [#54](https://github.com/Parthawe/our-table/pull/54) | Keyboard access to off-screen dishes, Home/End, arrows, Enter and Escape. | Full checks; all 60 fictional feed dishes reached with normal and reduced motion. |
| [#55](https://github.com/Parthawe/our-table/pull/55) | Deadlines and cancellation for speech grant and socket startup. | Full checks; mocked stalled grants, silent sockets, resets and late responses. |

The earlier fixes in #44–#48 are already on the inspected main: speech reset isolation, speech-budget regression coverage, public-demo keepsake protection and narrow-screen QR recovery. Do not reopen those as unfixed findings.

Useful references:

- `AGENTS.md` and `web/AGENTS.md`: current working boundaries and framework instructions.
- `handoffs/inspection-2026-12-01-current.md`: inspection against `63de887`; its five findings have PRs above, not merged fixes at this snapshot.
- `handoffs/submission-checklist.md`: sprint deliverables; several status entries predate later merges.
- `handoffs/launch-plan.md`: installation and network operation; some experience descriptions are historical.
- `handoffs/review-2026-12-01-experience.md`: earlier visual findings; recheck before repeating them.
- `planning/30-stranger-test-kit.md` and `planning/30a-observation-sheet.md`: existing participant-test materials.
- `web/src/components/live-encounter.tsx`: encounter orchestration.
- `web/src/lib/table-backend.ts`, `replay.ts`, and `speech/`: live/replay boundary and capture behavior.
- `web/src/server/plates.ts`, `keepsakes.ts`, `ledger.ts`, `speech-ledger.ts`: persistence and spending boundaries.

## Recommended order

| Order | Work | Why this comes first |
| --- | --- | --- |
| A | Review the five open fixes, then rehearse the combined version after Parth merges selected PRs. | Individual passing checks do not establish that the combined installation is ready. |
| B | Run the real display, microphone and phone path with fictional inputs, then observe three willing pairs. | Reach, room noise, browser permissions and visitor comprehension cannot be settled in another design document. |
| C | Make the source of each food and listening detail understandable in one note. | This is the strongest improvement to the project's meaning. |
| D | Make arriving, passing, recovering and leaving feel complete. | Those are the moments most likely to interrupt a public encounter. |
| E | Improve cultural fidelity and the few food forms that fail real examples. | Expand the drawing vocabulary only where an observed case needs it. |
| F | Consider optional discovery, history and richer keepsakes. | These add scope and consent decisions; they should earn their place through testing. |

## Highest-value experience improvements

### E01. Make listening visible at the reveal

Show one concise, source-attributed connection from each listening response, close to that participant's food. Let the pair read it before adding explanatory prose. Avoid a generic AI statement about love, family or connection.

Example drawn from the project's fictional test stories: the father kept experimenting with sauces; the mother stayed until the noodles were finished. These are distinct details. The system should preserve both rather than flatten them into a single claim that both parents cared.

Acceptance: both people can identify a detail contributed by the other and recognize why it appears. Every quotation is exact; paraphrases remain labeled. Listening changes the story layer without regenerating the food. Reuse existing components where this is already present.

### E02. A small way to reject an interpretation

Offer a quiet “That isn't what I meant” route inside the personal note. It can hide an unwanted phrase or send the participant back to correct its source text. Do not add a large editing workspace or silently redraw the dish.

Acceptance: the disputed phrase is excluded from saving; a correction changes the relevant revision only; any new model request is explicit and stays within the approved allocation. The pair can continue privately or end without correcting anything. This is proposed behavior, not authorization for another paid run.

### E03. Review exactly what will remain

Make the two saved story summaries available before the second save agreement. Keep the main table quiet: one short preview can replace the current note rather than opening another panel.

Acceptance: both seats can read the exact retained text; either can keep the encounter private. The save choice distinguishes the room's later pairs from the public internet. Summaries may contain personal details; do not promise anonymization merely because typed answers are dropped.

### E04. Give arrival and departure a clear shape

Before Begin, make the seating, turn-taking, approximate effort and option to type understandable. Measure duration before making a time promise. At the end, confirm whether the plate was saved, show the image option if available, and give one clear route to the next pair.

Acceptance: a pair can begin and finish without staff explaining basic controls. Neither person mistakes naming on paper for another required touchscreen input. Closing copy describes what actually happened; it does not claim that everyone felt connected.

### E05. Reconcile the emotional ending with the actual timing

The earlier line “It didn't exist an hour ago” does not fit a short encounter. A possible replacement is “You made this from two stories. Give it a name together.” Treat this as draft copy, not a measured outcome or approved final text.

Acceptance: the closing language is brief, truthful and readable from each seat. It makes room for the participants' response instead of telling them what the encounter meant.

## Broader backlog

Each item is a candidate. The suggested timing is a recommendation, not a commitment.

| ID | Suggestion | Benefit and acceptance check | Suggested timing |
| --- | --- | --- | --- |
| E06 | A consistent private/pass/end path | Either person can stop without being pressured to disclose or save. Distinguish passing a question, pausing capture and ending the encounter; verify every recovery path. | Sprint, if testing shows confusion. |
| E07 | Capture status beside the speaker | Each person can see Recording, Stopping and Microphone off where they are reading. Verify the indicator follows actual capture, including errors and reset; do not assume the operator corner is visible. | Inspect existing work first. |
| E08 | Confirm speech text only when needed | Keep a small correction route for a misheard dish or relationship. Avoid adding a mandatory review screen to every turn. Confirm that late final words and edits retain the correct speaker. | Sprint, if recognition errors recur. |
| E09 | Typed participation without apology | A person who cannot or prefers not to speak should be able to contribute the same memory and listening detail. Preserve entered text when switching input methods and keep the experience's language neutral. | Sprint. |
| E10 | Clear language selection | Check whether browser language and spoken language match. Support explicit recognition-language choice before adding live translation. Do not imply a recognizer's selected language proves accurate transcription. | After a real language test. |
| E11 | Optional translation with original text retained | Let participants read an interpretation in a chosen language while keeping the original accessible. Mark translations and avoid translating food names into generic substitutes. It needs a separate cost, latency and consent plan. | Later; decision required. |
| E12 | One useful helper line per question | Add an optional example or sensory prompt when a participant is stuck. Keep the full question available if the short corner wording loses its meaning. Test comprehension without a facilitator. | Sprint. |
| E13 | Respect a meal with no sentimental story | A remembered meal may be ordinary, painful or unrelated to family. Accept that answer without inventing warmth, diagnosing emotion or pushing for a relative. Private/end paths remain available. | Prompt and test audit now. |
| E14 | Avoid forcing incompatible foods into a recipe | Sweet beans and tangy patra can share an artwork as neighboring elements. Do not claim they form a traditional dish or an executable recipe. Test fish/Maggi, dessert/savory, drinks and unfamiliar foods. | Sprint prompt audit. |
| E15 | Keep unfamiliar food names | Preserve the participant's name for a dish. Use a generic visual form honestly when necessary, with the real name in the note; do not substitute a different cuisine because it is easier to draw. | Sprint. |
| E16 | Expand authored food forms selectively | Add only the shapes needed by observed failures: perhaps layered foods, soup, sweets or wrapped foods. Record before/after examples; retain one composed image per pair. | After stranger tests. |
| E17 | Make each food detail easy to select | Compare the current labeled controls with useful image hit regions on the actual touchscreen. Avoid invisible overlap and tiny hotspots. Keep a keyboard route and visible labels. | Physical test first. |
| E18 | Optional return of earlier plates' two-story note | The current D34 grid reveals food names only. An optional “How it began” could open both approved source summaries in one note and return to the pair's plate. This would restore an earlier cross-pair idea, but changes an adopted interaction. | Product decision, then a small prototype. |
| E19 | An understandable empty archive | Show an explicitly fictional example or a truthful invitation to be the first contribution. Never present test stories as real visitors. Test zero records, one record and a long feed. | Inspect existing behavior first. |
| E20 | A quieter sense of the table's history | An optional count of real, consented contributions or a small day marker could make accumulation legible. Use actual local data, explain resets, and avoid popularity rankings or invented activity. | Later, if it helps orientation. |
| E21 | Optional food history in the same note | Personal story stays primary. A separate, sourced “About this food” note could distinguish a brand's history, a dish's origins and regional variation. Show uncertainty and sources; do not perform broad retrieval during every encounter. | Later; content and sourcing work. |
| E22 | Explain the museum border without interrupting | A quiet credit could identify the real plate that supplied its border and link to its source. Keep it separate from the participant's food story; do not imply MoMA supplied every image. | Later, or a small credits surface. |
| E23 | Resolve whose border the keepsake keeps | PR #51 uses the right seat's border for one shared image. Alternatives are one jointly chosen border or two seat-specific images. Make this a deliberate choice; avoid adding a border-picker step without evidence it matters. | Decision after testing #51. |
| E24 | Make phone access usable when Wi-Fi fails | Explain “same Wi-Fi,” expose the short link or download route, and test venue client isolation. A local image export for staff may be a useful fallback. A public hosted keepsake requires a separate privacy and hosting decision. | Sprint hardware rehearsal. |
| E25 | A paper card that belongs to the result | Design a small card with space for the handwritten name and an optional brief phrase chosen by the pair. Keep names optional. Do not photograph or digitize handwriting automatically. An encounter marker could help staff match cards without exposing story text. | Physical design decision. |
| E26 | Honest waiting and bounded recovery | Keep conversation available while work runs, but do not ask repeated filler questions to disguise a stalled request. Show a quiet status when needed and offer a deliberate retry, private continuation or end. Do not invent progress percentages. | Sprint. |
| E27 | A disconnected-mode fallback | The authored replay should remain clearly labeled. A failed live encounter must not silently turn into somebody else's sample plate. Staff can choose replay for demonstration; participants should know what is happening. | Rehearsal now. |
| E28 | Local operator readiness check | Before opening the table, check the build, input selection, permissions, configured limits, file readability, free space, keepsake address and sample fallback without making a paid request. Keep technical details out of the visitor surface. | Sprint, reuse existing controls. |
| E29 | Retention and withdrawal procedure | Decide how long consented local plates and keepsakes remain, who removes them, and how a visitor identifies theirs. Explain the difference between removing a live link and recalling an image already downloaded. Do not fabricate policy text. | Team decision before public participation. |
| E30 | Recover safely after restart | Saved contributions should remain durable, but private in-progress words should not silently persist. Document the intentional tradeoff and test restart before save, during save and after save. Do not add raw transcript autosave by default. | Sprint operational test. |
| E31 | Accessible layout on the actual display | Test seated reach, glare, rotated text, zoom, high contrast, color-independent seat cues, focus, touch accuracy and long text. Fix observed problems within the established table composition. | Sprint hardware test. |
| E32 | Permission and device-loss recovery | Refusing the microphone, unplugging the receiver or losing recognition should offer typing and release capture. Do not ask participants to change OS settings in the middle of a story. Give staff a separate setup route. | Sprint. |
| E33 | Operator observation without recording visitors | Use an anonymous paper observation sheet for stalls, misunderstandings, retries and voluntary reactions. Do not collect raw audio, stories, names or telemetry merely to prove engagement. | Three-pair test. |
| E34 | A presentation that shows the listening contribution | Show a memory, the partner's selected detail, the resulting story layer and the named physical card. Distinguish authored replay, mocked tests and real participant outcomes. Refresh images after the final visual revision. | Before submission. |
| E35 | A predictable room setup | Place the screen, two seats, microphones, paper and pen so visitors understand where to sit and what belongs to them. Provide an accessible alternate position where the physical setup requires it. Plan a reset between pairs. | Venue rehearsal. |

## Ideas to leave out unless Parth changes the brief

Accounts, participant-name registration, email collection, public audio, facial recognition, automatic handwriting capture, restaurant recommendations, a recipe generator, multiple dish variants, 3D food, a social feed, likes, leaderboards and an always-listening room recorder would each add a different product or consent problem. They are not needed to demonstrate this encounter.

Keep museum collection exploration optional. A direct collection connection is not required by the sprint prompt. Do not add another service, mandatory question, animation or artifact simply to make the technology look busier.

## Decisions that affect the strongest ideas

Ask only the decisions that block the selected work, not this entire list at once.

1. Should earlier dishes remain label-only, or regain the optional two-story note? D34 currently says label-on-dish.
2. Is the shared phone image with the right seat's rim sufficient, or does the pair need another choice? #51 makes the current default explicit.
3. How much correction should a participant have: hide a phrase, edit source text, or retry the listening interpretation? Each has different state and cost implications.
4. What exactly may later pairs see, for how long, and how does removal work at MoMA?
5. Which languages and input methods must be ready for the actual participants? Do not promise live translation before testing it.
6. What does the phone takeaway need to preserve: image only, a chosen phrase, or a story? Image-only is the current boundary; changing it changes consent and storage.

## How to choose the next batch

For each shortlisted idea, answer:

- What observed problem does it fix? If none has been observed, label it a hypothesis.
- Does it improve listening, understanding, access, reliability or departure?
- Can it reuse a current component and preserve the five-question arc?
- Does it add capture, personal data, latency, a model request or another decision for the participants?
- What small test would show that it helps, and what result would make us drop it?
- Does it compete with stranger testing, the deck, the backup run or venue setup before December 4?

My proposed first feature batch, after the open fixes and a hardware run: E01 (listening clarity), E03 (exact save preview), and E04/E05 (arrival and ending). If participant tests show a more serious input, reach or recovery problem, fix that first. E18 (earlier source stories) is the most promising larger extension, but it requires reconciling D34 rather than quietly reversing it.

## Validation and handoff back to Parth

Use authored fictional data for development. For code changes, add a test that would expose the original failure, then run the relevant checks from `web/`. Use isolated checkouts without environment files for offline browser tests. `npm run check` covers lint, type checking, Node tests and the production build; the dedicated browser scripts in the open PRs are additional checks. The contract checker is `python3 contracts/checks/validate.py` from the project root.

Hardware rehearsal should cover both people, full turn-taking, unrecorded warm-up and Q3, typed fallback, long answers, the reveal, physical naming, both save choices, phone access, an earlier dish, reset and a simulated failure. Do not call it validated on hardware until that run actually happens.

Return a short recommendation with no more than three immediate work packages, the decisions those packages need, what can wait until after the sprint, and any conflict with the current code or decision log. Link to the relevant existing PR instead of rebuilding its fix. Keep proposed wording and feature sketches clearly labeled until adopted.
