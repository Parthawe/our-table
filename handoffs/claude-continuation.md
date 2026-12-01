# Prompt for Claude: read this first

```text
Continue Our Table, Parth and Alfonssette's project for the MoMA × Anthropic Creative Sprint (Create Connections). Final materials are due Friday, December 4, at 1 p.m. EST.

Read CLAUDE.md, AGENTS.md and handoffs/submission-checklist.md first, then the parts of this handoff you need. The checklist lists every deliverable, its status, its owner and the next step.

Work in your own git worktree and branch, then commit, push and open a pull request against main. Parth merges. Don't post, send or submit anything; Parth or Alfonssette does that. Claude Haiku 5.5 calls are approved within the app's $1.50 ledger. Don't buy credits, raise the ledger cap, read web/.env.local, or connect Black Forest Labs.

Start by asking which checklist item to take on, unless the request already names one.
```

## Current status (December 1, 2026, evening)

This section supersedes the November 30 provider walkthrough and "immediate task" below. Those sections stay as a historical record.

- **The app works locally.** `npm run table` in `web/` serves the corner table at `http://127.0.0.1:3100/table-mode` on the installation Mac. Claude Haiku 5.5 paints the dish from 17 authored food forms (D22) in about 3 to 5 s and writes the listening layer in about 5 s, measured on authored test memories. `/table-mode?replay=1` plays a test encounter offline.
- **Claude:** workspace `Our Table Pilot` with a $1.50 monthly limit and a key Parth saved (his report). Haiku use within the app's $1.50 cumulative ledger is approved. The ledger, not this file, records spend.
- **Speech:** Chrome's built-in recognition (D21). Deepgram setup was dropped (D16); the code still supports a Deepgram key with a $2 ledger, but the first Deepgram call needs Parth's go-ahead. Real speech has not been tested at the table.
- **Images:** no image model. Black Forest Labs account preparation was never confirmed. Whether to generate food with FLUX is an open decision for Parth (checklist item 21).
- **Public:** the repository is public, and GitHub Pages (https://parthawe.github.io/our-table/, `/replay/`) shows a replay of authored test encounters. A hosted live table on Render is ready in code (`render.yaml`, `handoffs/hosted-live.md`) and waits on Parth's account.
- **Design:** decisions D20–D32 in `planning/11-decisions-and-questions.md` describe the current table. PRs #33 (page curation), #34 (clean table, D32) and #35 (dish grid) were open and unmerged when this was written.
- **Not yet done:** stranger tests, the venue screen and mics, a deck and backup video showing the current look, the midweek post. See the checklist.

The adopted-experience and interface sections below describe the November 30 side-by-side sample. The current table is corner seating with five questions; see `AGENTS.md` ("Current table") and D20 onwards.

# Our Table: complete project handoff and delivery plan

Prepared November 30, 2026, America/New_York. This file consolidates the project's origin, decisions, experience, current implementation, provider preparation, open questions, and proposed path through the sprint. It is a project record, not a verbatim transcript export or a claim that Claude has received the files. No Claude session or provider connection was started by preparing it.

Read the current status and authorization first. The detailed plan below is a proposed work sequence; it does not authorize its later implementation, spending, deployment, or publication steps. User-reported account progress is distinguished from observed repository state and historical test results.

## Contents

- [Start here](#start-here): repository, current context, and migration boundary.
- [Current status](#current-status-december-1-2026-evening): what is true now; read this before the rest.
- [Immediate task and authorization](#immediate-task-and-authorization-november-30-superseded): the November 30 boundary, now historical.
- [Read these files](#read-these-files): supporting source map.
- [Adopted experience](#adopted-experience): the short visitor flow.
- [Current implementation](#current-implementation): what exists and how it was checked.
- [Source stories and attribution](#source-stories-and-attribution): supplied examples and their limits.
- [Costs and unfinished live work](#costs-and-unfinished-live-work): budget and dependencies.
- [Sprint and shared references](#sprint-and-shared-references): dates, documents, and artwork.
- [Writing, design, and collaboration](#writing-design-and-collaboration): working standards.
- [Project origin and decision history](#project-origin-and-decision-history): how the concept changed.
- [Thesis and what to test](#thesis-and-what-to-test): artistic intention and untested hypotheses.
- [Detailed encounter using fish and Maggi](#detailed-encounter-using-fish-and-maggi): changes after every answer.
- [Interface and visual specification](#interface-and-visual-specification): plate, notes, history, archive, and typography.
- [Architecture and data boundaries](#architecture-and-data-boundaries): existing structure and proposed live system.
- [Provider accounts and billing walkthrough](#provider-accounts-and-billing-walkthrough-november-30-superseded): November 30 account steps, now historical.
- [Delivery plan from now to a real pilot](#delivery-plan-from-now-to-a-real-pilot): ordered work packages and completion evidence.
- [Failure and recovery decisions](#failure-and-recovery-decisions): incomplete, late, wrong, interrupted, and withdrawn results.
- [Verification plan](#verification-plan): technical checks and participant evaluation.
- [Sprint delivery and presentation plan](#sprint-delivery-and-presentation-plan): midweek, onsite work, and stage demonstration.
- [Decisions to make in order](#decisions-to-make-in-order): remaining choices and proposed defaults.
- [Completion criteria and source register](#completion-criteria-and-source-register): what counts as done and where claims came from.
- [First prompt for Claude](#first-prompt-for-claude): the exact continuation instruction.

## Start here

Continue in the existing local repository:

`/Users/parth/Documents/ChatGPT/Claude X MoMA`

Remote (public since the GitHub Pages replay): https://github.com/Parthawe/our-table

The code and provider instructions were checkpointed in `6133498`, on `main`; `6aee5a6` added the initial Claude handoff. This expanded plan follows those checkpoints. Check the actual current Git status and log before acting. Keep any later user changes. Do not reset, clean, stash, create a replacement project, or start duplicate implementation chats.

The `claude` executable was found on this machine. Installation, login, current subscription, and Claude Code billing mode were not tested. Do not use the Our Table API key to fund coding-agent activity. If an eligible existing Claude subscription is available, use its Claude Code login; otherwise resolve the coding-assistant billing separately before proceeding. The $5 allocation below is for the installation's pilot workload.

## Immediate task and authorization (November 30, superseded)

Historical. The current authorization is in `AGENTS.md` and "Current status" above. On November 30, Parth wanted the project continued in Anthropic Claude. His latest substantive task was step-by-step Deepgram project selection and billing checks. Continue one step at a time and wait for his observed result before moving to key creation or the next provider.

- Approved providers: Deepgram Nova-3 Multilingual; Anthropic Claude Sonnet 5.5; Black Forest Labs FLUX 3 Image, initially 1K.
- Approved pilot usage ceiling: **$5 total**, including rehearsals, retries, and usage paid with promotional credits. Suggested allocation: $2 speech, $1.50 Claude, $1.50 image generation.
- The proposed $40 full-sprint ceiling is **not approved**.
- Explicit current restriction: **do not connect anything or make paid calls yet**. Do not acquire/transmit audio, create a real environment file, use stored keys, buy credits, enable automatic purchases, deploy, publish, send external messages, or submit to organizers.
- Provider selection and the budget do not authorize implementing live adapters or removing the microphone/camera response policy.
- Do not request keys in chat or inspect password managers/environment files to retrieve them.

### User-reported account progress

| Provider | What Parth confirmed | Still unknown |
| --- | --- | --- |
| Claude | Workspace `Our Table Pilot` created; $1.50 monthly workspace limit set; API key saved by Parth | Actual key scope, expiry, account credits, auto-reload status, and billing eligibility have not been independently inspected |
| Deepgram | Account created/signed in; dashboard reached | Selected project, available balance, payment method, auto-load status, key creation, and opted-out tariff |
| BFL | Keeping FLUX selected | Account, project, balance, top-up minimum, auto-top-up status, and key setup not confirmed |

Last instructions to Parth: select Deepgram's automatically created first project, because promotional credit is attached to it; optionally rename it `Our Table Pilot` if dedicated to this work; open Billing; check balance/payment method/auto-reload; turn auto-reload off if enabled; don't add a card or purchase. If billing only offers an upgrade/payment prompt, leave it unchanged. Await the balance and whether auto-reload is off or unavailable. No result has yet been supplied.

## Read these files

1. `AGENTS.md`: authorization, ownership, scope, working rules.
2. `handoffs/setup-status.md` and `handoffs/foundation-status.md`: delivered app, prior checks, limits, local preview process.
3. `planning/26-provider-choice-and-cost.md`: account instructions, assumptions, sources, billing unknowns.
4. `planning/18-recommended-sprint-direction.md`, `planning/04-experience.md`, `design/interface-spec.md`: adopted concept and interaction rules.
5. `contracts/README.md`, `contracts/v1/rules.md`, `contracts/provider-readiness.md`: versioned interfaces, evidence, input revisions, stale-result and consent boundaries.
6. `planning/23-kickoff-decisions-and-next-steps.md`, `planning/24-implementation-launch-plan.md`, `planning/25-local-sample-acceptance.md`: organizer guidance and delivery scope.

`planning/README.md` is the current index. `planning/OUR-TABLE-MASTER-BRIEF.md` is the longer narrative. Older documents sometimes say planning only or that nothing has been built; dated status and actual code supersede those historical implementation claims. Do not revive discarded scope from early concept studies.

## Adopted experience

Two people sit side by side at the same edge of a horizontal screen table. Two empty plate outlines begin the encounter.

1. Unrecorded warm-up: **What did you eat today?** Natural introductions are fine. No names form, microphone acquisition, buffering, or transcription during this step.
2. Deliberate capture notice/Begin, then both meal memories: **What's a meal that reminds you of someone?** Helper: **Who were you with? What do you still remember? A smell, a texture, something somebody said.** Explicit Done ends each turn.
3. After both meal turns finalize, freeze their input revision and start **one food image job**. No individual generated dish previews.
4. Both listening responses: **What's one detail from their story that stayed with you? And why that one?** Said to the partner. These shape a separate layer of phrases, explanations, attribution, and grounded authored motifs. They do not silently regenerate the food image.
5. Stop capture after listening. Combine the food image and listening layer; one adjacent note opens per selected food detail. Missing history can remain unavailable. No mandatory filler question to mask generation delay.
6. **What would you name it?** Together, on a physical paper card with a pen. Confirmation unlocks earlier-plate browsing. No digital handwriting, OCR, or assumed digital title transfer.
7. Optional earlier dish: overview → the two stories that created it → overview; Close dismisses only the note, Back to our plate restores the own result.

Physical card naming, source/listener attribution, one image, two independent output revisions, one note beside the plate, and own/archive separation are essential. QR is secondary and absent unless a real stable link exists. Restaurants/maps, public audio clips, 3D, image variants, and broad history retrieval are deferred.

## Current implementation

`web/` contains a Next.js/React/TypeScript **stored-sample click-through**. It has no live capture, AI requests, durable save, real keepsake URL, authenticated operator actions, or public approval flow. Its response policy blocks microphone and camera. State is React memory only; reload/reset/remount clears it.

The food drawings are authored SVG sample assets, not generated participant outcomes. Caveat is genuinely self-hosted with its license. Public rendering snapshots are in `web/src/fixtures/public/`; private encounter fixtures must stay out of the runtime/client bundle.

Important app files:

- `web/src/components/sample-encounter.tsx`: participant flow and note interactions.
- `web/src/lib/encounter.ts`: state transitions and stale-note guards.
- `web/src/lib/sample-data.ts`, `notes.ts`: explicit sample adapter and adjacent-note content.
- `web/src/lib/encounter.test.ts`: seven state/fixture tests.
- `contracts/v1/schema.json`: version 1.0.0 contract.

Prior verification passed: app lint/types/seven tests/build; browser and keyboard flow; 390-pixel viewport; capture-off HTTP policy; seven contract fixtures and 47 cases. These are historical test results, not a claim of live provider readiness. Repeat checks only as needed for new changes or failures.

The preview was left running at http://127.0.0.1:3100/table. Process information in the foundation handoff may be stale; check before reuse or stopping anything. No public site exists.

### Commands, if later needed

Use Node 22.14+ and npm. Default shell was Node 18; `/usr/local/bin` supplied Node 22 during checks. Read `web/README.md` and `web/AGENTS.md` before app edits.

From `web/`, `npm run check` runs lint, route types/TypeScript, tests, and build. On this machine it was run with `PATH=/usr/local/bin:$PATH npm run check`.

From root, `python3 contracts/checks/validate.py` checks the contracts without providers.

Do not run provider quickstarts, auth probes, playgrounds, or SDK calls during the current account walkthrough. Local app verification is distinct from transmitting stories to a provider.

## Source stories and attribution

- A, left seat: Alfonssette's father's fried fish with coconut–tomato sauce. He entered business while wishing to be a chef, and kept experimenting and cooking for his family.
- B, right seat: Parth's mother's vegetable Maggi as a way of feeding him well. Specific vegetables are unspecified.
- Listener A responds to B's story about enduring care. Listener B responds to A's father's continuing culinary wish through family cooking.
- Shared composition: vegetable Maggi, crisp fish, coconut–tomato sauce. Do not invent a new national/cultural identity for it.
- The earlier soup/bread pair is explicitly fictional, not visitor data.
- The habichuelas con dulce / patra discussion was an ingredient-pairing test; no personal backstories were supplied for it. The bicycle motif was hypothetical, not a fact about either creator.

## Costs and unfinished live work

The planning allowance is $0.25/pair for six total mono minutes, two Claude calls totaling 6,000 input/4,000 billable output tokens, and one 1K image. No timings or token counts have been measured on real sessions. Verify all current pricing before use.

Deepgram opt-out (`mip_opt_out=true`) is proposed for personal stories. The exact account tariff remains unverified. Claude has a reported $1.50 monthly workspace limit; equivalent small hard caps for Deepgram/BFL were not verified. Disabled auto-top-ups and usage alerts do not implement a combined $5 cap. Before a later approved live pilot, add a durable cumulative budget/job ledger that reserves in-flight costs and prevents duplicate image submissions. Monthly limits may reset December 1; the pilot's $5 allowance must not reset.

Anthropic now documents subscriber API credits for eligible Max/Ultra/Team plans, with a seven-day wait for new subscribers. The sprint subscription's eligibility is unconfirmed. Do not assume those credits fund Claude Code or become available before December 4. No new subscription or credit purchase is authorized.

Unresolved: actual hardware and audio quality; retention/publication permission; non-speech access; missing/incorrect transcript recovery; late or failed image behavior; operator transcription of card names; final presentation duration. These decisions must not be silently invented while implementing.

## Sprint and shared references

Prompt: **Create Connections**. Two-person team; digitally native component required. The project need not use MoMA collection art.

- Midweek update: December 2, 5 p.m. EST, Discord show-your-work per kickoff; draft not submitted.
- Onsite December 3 and 4: Cullman Education Building, 4 West 54th Street, New York.
- Final materials cutoff: December 4, 1 p.m. EST per kickoff; presentations 3–4:30 p.m. A short deck-led demonstration is planned; exact slot remains unconfirmed.
- Organizer intent to display projects does not grant permission to publish participant stories, voices, or handwriting.

The partner dossier, the concise decisions Doc and the shared Drive folder are private Google items. Ask Parth for access; their links are not kept in this public repository.

Adopted storyboard: `output/our-table-storyboard/15-adopted-two-layer-plate-storyboard.png`. UI studies 13/14 are in the same directory. Images are concepts, not proof of working functionality. Inspect actual images rather than relying on descriptions.

The new Claude session may not have Codex's Google Drive/Gmail tools or chat history. Use repository files first; ask for a missing source only if the task requires it. Do not claim the Codex chat itself was imported or that account access transferred.

## Writing, design, and collaboration

Be direct and precise. Honor the project's illustrated table style, genuine Caveat, readable supporting text, source attribution, and complete recovery states. Avoid generic dashboard styling and unsupported claims. Relevant local skills, if accessible:

- `/Users/parth/.codex/skills/no-ai-slop/SKILL.md` and its evaluation pass.
- `/Users/parth/.codex/skills/parth-design-taste/SKILL.md`.
- `/Users/parth/.codex/skills/anti-vibecoded-design/SKILL.md`.

Do not start new chats/agents or change file ownership automatically. The original Codex delivery tasks completed their recorded handoffs. Confirm no other writer is active before future app edits; preserve user work and existing boundaries. Keep implementation and secrets out of shared planning prose. Future user instructions may authorize a new scope, but this document does not.

## Project origin and decision history

### Organizer brief and original intent

Parth and Alfonssette were selected for the MoMA × Anthropic Creative Sprint. Their invitation asked for confirmation by November 25 and attendance on December 3 and 4. Alfonssette replied on November 24 confirming both people's participation. This is completed correspondence, not an outstanding invitation to reply again.

The organizer prompt is **Create Connections**. Participants work in teams of two, experiment with Claude and other creative tools, and create an original work with a digitally native component. The official guide explicitly permits interpretations unrelated to MoMA's collection. A food-and-memory encounter can respond directly to the prompt without importing collection imagery.

The originating idea was an online dinner table where personal stories lead to food. Conversation made the social mechanism more specific: each person first shares a meal memory, then demonstrates attention by responding to the other person's story. Their memories become one shared plate, and the archive connects that encounter to other people who have sat at the table.

### How the experience developed

| Discussion stage | Question or idea | Current resolution |
| --- | --- | --- |
| Voice input | Camera presence detection, sound activation, or always-on recording? | No camera. Explicit Begin/Done and known A/B turns. No background or warm-up capture. |
| Original meal images | Recreate each person's remembered dish, then a third combined image? | Two empty settings first; only one final shared food image. Avoid disappointing comparisons with a supposedly exact remembered meal. |
| Combining foods | Automatically choose a new cuisine that happens to include both ingredients? | Preserve the actual foods and their source stories. Do not invent a Japanese or other regional identity merely because noodles and fish coexist there. |
| Sweet and savory | Must every ingredient be mixed into one recipe? | No. A shared composition may keep distinct portions recognizable. The installation proposes an artwork, not a tested edible recipe. |
| Generation timing | Start after the final listening answer? Ask a third question while waiting? | Start one food job after both meal memories. Listening shapes a separate layer while it runs. Extra mandatory delay prompts were removed. |
| Seating and display | Two people opposite each other at an upright screen or projected plate? | Side by side at the same edge; the screen is the intended horizontal table. Actual hardware remains unconfirmed. |
| Naming and saving | Type names, digitally write a title, collect email/phone, send a result? | No participant-name form. Plate naming happens on a physical card. No email/phone collection or automatic sending is selected. |
| Visual style | A menu of generated dishes, sparse ingredients, photorealism, or an illustrated table? | An authored illustrated surface with one focal plate, selected conversation fragments, and grounded small drawings. Avoid a menu/product catalog. |
| Archive | Browse others before starting or after finishing? | After naming the own plate. The intent is to meet the own result before comparison; this remains a design rationale to evaluate. |
| Origin versus history | Show a family story and general food history together everywhere? | Personal source first, optional verified food history in the same adjacent note. Broad retrieval is deferred. |
| Final scope | Many closing questions, public voice clips, restaurant search, 3D, decorative QR? | Reduced to one complete encounter, two layers, physical naming, and one earlier-origin discovery. Other features deferred. |

The seven-question version included the warm-up, meal memory, listening response, “Why was that part in your story?”, naming, “Who would you want to eat this with?”, and selecting a sentence for others to hear. It was shortened because it risked becoming a long interview. The extra loop-closing question and take-away reflection are not mandatory. Public voice selection is outside scope. Do not reintroduce these because they appear in older notes.

The original closing line about a dish not existing “an hour ago” was evocative but inaccurate for the short encounter and overstated authorship. Current approved planning copy is **“Your plate is on the table now.”** followed by **“It began with both your stories.”** The pair's actual handwritten title may replace “Your plate” only if a chosen workflow makes that title available digitally.

### What changed from planning to implementation

Early requests explicitly prohibited building. On November 30, Parth later authorized initial repository/setup work and separate delivery chats. The local sample was then implemented and checked. This supersedes historical “nothing built” claims for that scoped sample, but does not authorize live capture or paid integrations.

Three initial delivery tracks completed: app foundation, voice/AI contracts, and table-experience specification. The originating setup chat reviewed their outputs, integrated through the foundation track, and pushed checkpoints. Their history is preserved in `handoffs/`; don't start those tasks from scratch.

## Thesis and what to test

The working thesis is that a meal memory offers a concrete route into a personal conversation, and a listener's response can make attention perceptible. The shared plate gives the pair an object that holds both contributions. Earlier dishes extend that exchange to people outside the current pair.

The artistic work lies in the relationship between the spoken memory, what another person keeps of it, and the visual object they name together. A good-looking food picture alone does not demonstrate the concept. The technology must make the listening contribution visible while leaving the human exchange central.

Claude can interpret evidence and propose a composition. It cannot certify a family memory's meaning, diagnose an emotion, or establish that two people feel closer. Exact quotations, paraphrases, and interpretations must remain distinguishable.

These hypotheses remain untested with real participants:

| Hypothesis | Useful observation | Evidence against it |
| --- | --- | --- |
| Food is an approachable opening | People can answer without the facilitator inventing a story for them | Confusion, pressure to disclose, frequent passing |
| The response makes listening visible | Storytellers recognize the selected detail and its meaning | It feels like a repetition exercise or a misreading |
| Both people recognize the shared composition | Each identifies their food and a meaningful detail | One contribution dominates or disappears |
| Listening can occupy the image job | Little unexplained wait remains after the second response | Quick responses expose a long delay |
| Notes deepen understanding | Food selection leads to a useful, specific explanation | Explanations feel arbitrary or clutter the surface |
| Physical naming marks a shared outcome | Both engage with the card without needing digital instructions | Naming stalls the encounter or feels unrelated |
| The archive extends the connection | People understand the two sources of an earlier plate | Browsing feels like a food menu or story exposure |

The discussion mentioned intimacy research, but no research citation has been verified here. Keep the mechanism framed as a hypothesis. A six-minute encounter is a pacing target, not measured performance or a required length.

## Detailed encounter using fish and Maggi

The following is a walkthrough of the intended real system. The current app replays stored paraphrases instead of capturing these responses.

### Before the first recorded question

Two empty settings establish the two seats. Both people answer **“What did you eat today?”** briefly. Nothing from that warm-up becomes evidence or an image prompt. Introductions are welcome without recording or collecting names.

The notice should explain what is captured, which external services process it, and what can be saved or shared. Capture participation, keeping a result, and contributing to an archive are separate decisions. Exact participant wording is still to be agreed. Begin can start only the permitted meal-memory capture, with an actual active-device acknowledgment before showing Recording.

### Meal A

Prompt: **“What's a meal that reminds you of someone?”**

Helper: **“Who were you with? What do you still remember? A smell, a texture, something somebody said.”**

Source A describes fried fish with coconut and tomato sauce, and her father experimenting in the kitchen. His work was in business, but cooking remained an ambition and a way of attending to his children.

After Done, preserve the finalized turn and food details privately. The system has one person's contribution; it must not generate the final shared plate yet. Do not add specific fish species, garnish, vegetable quantities, or an exact recipe that wasn't supplied.

### Meal B

The same prompt appears for B. Source B describes his mother's vegetable Maggi. Others might object to adding vegetables, but to him the preparation recalls her care and desire to feed him well.

After B's Done and final transcript drain, both meals are usable. Freeze their input revision. Claude can propose **vegetable Maggi with crisp fish and coconut–tomato sauce**, with references connecting noodles/vegetables to B and fish/sauce to A. The visual job begins now. This is a proposed composition, not a claim it recreates either remembered dish exactly.

The initial food image cannot include future listening evidence. No intermediate image is shown as A's or B's personal meal. The image can remain in progress backstage while the pair responds to each other.

### Listening A

Prompt: **“What's one detail from their story that stayed with you? And why that one?”** Instruction: **“Tell your partner.”**

A responds to B. In the supplied exchange, she notices care carried forward through eating well, even when others don't understand the preparation. This is a listener interpretation, not automatically B's own self-description. Any idea about future children must not become a biographical fact.

This supplies a source-attributed trace beside the B-derived part of the plate. It can inform an explanation such as care expressed through feeding, clearly marked as interpretation. It does not trigger a new food image.

### Listening B

B responds to A. He notices that her father kept the wish to cook alive in the intimate setting of family, despite choosing another profession.

This supplies another trace beside the A-derived food. The two source roles differ: A contributed the father/fish memory; B noticed a particular meaning in it. Keep those roles visible. After both listening turns finish, stop audio and await stop acknowledgment. Build the ready story layer from both listening responses and the meal evidence.

### What the final plate contains

| Element | Source | Meaning boundary |
| --- | --- | --- |
| Noodles / vegetable Maggi | B's meal memory | Preserve the family preparation without inventing which vegetables |
| Crisp fish | A's meal memory | Preserve the fish without inferring a species or exact appearance |
| Coconut–tomato sauce | A's meal memory | Ground the visual brief in stated ingredients |
| Short trace about enduring care | A's response to B | Label as listener reflection/paraphrase, not a verbatim source quote |
| Short trace about continuing to cook for family | B's response to A | Preserve storyteller/listener distinction |
| Cooking-pan drawing | Authored cooking association | Not proof that the speaker mentioned a particular pan |

Food and listening must be inspectably separate. Hide/show the layer or use a carefully labeled presentation comparison to demonstrate that the same food asset remains while the meaning around it changes. Do not make participants operate a technical layer toggle unless that interaction earns its place in the final installation; it is useful for the current sample and presentation.

Selecting a food detail opens its meal source, what the partner noticed, and the composition interpretation in one adjacent note. The current app uses labeled buttons, which are preferable to pretending a generated bitmap has accurate tap geometry.

Then the pair writes a name on a paper card. The screen confirms naming without pretending to read the card. Only afterward can they explore the earlier soup/bread example and its two origins, then return to their own unchanged plate.

### Second composition example

Habichuelas con dulce and patra / alu vadi were introduced to test unfamiliar food names and sweet/savory pairing. The first was described as a Dominican sweet bean preparation; the second as a tangy rolled-leaf preparation associated in the discussion with Gujarati/Maharashtrian food. These descriptions are conversation context, not a verified ingredient/history database.

Do not invent a family relationship or emotional narrative for this pair. A possible visual composition keeps sweet and savory portions separate on one shared setting. Whether it is an appealing recipe is not established. Verify names and ingredients before using factual annotations; don't silently replace an unfamiliar food with a familiar-looking one.

## Interface and visual specification

### Surface and hierarchy

The desired work is a shared table surface, not a chat window or restaurant menu. Keep the plate prominent, short fragments nearby, and deeper stories in a reserved note area. The surface may feel busy and personal through a few grounded objects and phrases, but operational instructions must remain clear.

Use top-down 2D illustration. Warm paper/cloth, coherent line work, texture, and expressive handwriting are the direction visible in the concept studies. Exact final palette, texture, and references remain unselected; current sample colors and authored SVG food are implementation studies rather than final art approval.

Both people read from the same side. Do not rotate half the interface for opposite-seat reading. Validate reach, viewing angle, glare, orientation support, mounting safety, and text size on actual equipment. A large monitor placed flat is not assumed to support that installation just because it can be physically rotated.

### Type and imagery

Caveat is selected for short prompts, traces, and note headings. The current app has a licensed, self-hosted variable font and its provenance. Supporting body copy and controls use readable system sans-serif. Concept-image raster lettering only approximates Caveat and must not be reused as UI text.

For the future generated food image: top-down view, coherent illustrated treatment, identifiable food from both inputs, no embedded names, UI copy, or QR. Leave room for the independently rendered layer. Final text belongs in the DOM rather than in an image generator's output. Test whether a matching table background or another integration treatment works before promising transparency or an isolated cutout.

### Personal note

- Open one selected food detail's personal note beside the plate.
- Show the source story, listener reflection, and labeled interpretation without exposing raw private evidence.
- Selecting another detail replaces the note and starts at that detail's personal view.
- Close or Escape dismisses it and restores focus to the appropriate trigger.
- Opening a note never starts capture, changes the food asset, or dispatches a generation request.
- Reserve layout space so the plate doesn't jump or disappear as notes change.

### Optional “About this food” history

History is distinct from the personal story. A brand's origin, a preparation's cultural history, and a family's recipe are different scopes. The discussion about Maggi/Julius/Switzerland was an example of a possible conversation starter, not a verified historical passage to publish.

A future verified history record needs a source URL/title, concise account, scope, and verification date. Open it in the same note area; Back returns to personal, Close dismisses. If absent, say history is unavailable or omit the action. The current reduced demo does not need automatic historical retrieval.

### Earlier plate

The envisioned chronological tablecloth can suggest other encounters beyond the focal plate. The first working sample needs only one fictional earlier contribution; it does not implement an infinite archive or gesture-driven table.

Only after physical naming: browse → select earlier plate → overview → Meet the two stories → two origin summaries. Preserve both sources in one note. Plate overview changes the note view; Close clears only the note; Back to our plate clears archive selection and restores the original contribution. Keep a labeled own-plate return, with its exact thumbnail where available.

Real archive content must be approved for the displayed fields. A sample label cannot be removed merely because a fixture has an approval-shaped object. Do not publish a person's voice, full transcript, name, or handwriting by default.

### QR and keepsake

The preference is a small code beside the plate, but QR is not required for the first real exchange. It must encode a genuine stable own-result URL and be tested at venue size/distance. A generated decorative square is not a working code. Current samples omit it rather than fabricate persistence.

If later selected, make the own contribution, currently browsed archive plate, and QR target explicit and separate. Decide private/unlisted versus authenticated access and what a forwarded URL exposes. A BFL temporary asset URL is not a keepsake. Digital transcription of the paper-card title remains a separate choice.

## Architecture and data boundaries

### Current stack and routes

| Layer | Current state |
| --- | --- |
| Web | Next 16.4.6 App Router, React/React DOM 19.3.1, TypeScript 6.0.3 |
| Tooling | npm lockfile, ESLint 10.16.0, Node minimum 22.14.0 |
| `/` | Local route index |
| `/table` | Complete stored-sample participant flow |
| `/plate/demo` | Static preview of the same fish/Maggi public sample |
| `/operator` | Unauthenticated static capability shell, no real operations |
| Capture | Always stopped; microphone/camera disabled in response policy |
| Persistence | None; current encounter is in React memory |
| Images | Two authored sample SVGs, no live generation |

Preserve existing working pieces. Do not rewrite the UI to integrate providers. Add adapters behind explicit boundaries once authorized. The actual version-matched Next docs and `web/AGENTS.md` matter more than recalled framework defaults.

### Proposed live responsibilities

| Component | Responsibility | Must not do |
| --- | --- | --- |
| Browser | Turn controls, permitted mic acquisition, captions, rendering, notes, physical naming confirmation | Hold permanent keys, decide public approval implicitly, generate on every render |
| Session coordinator | Own session/turn identity, revisions, completion, capture status, lifecycle | Advance a turn from silence or attach late results to the newest visitors |
| Speech adapter | Deliver interim captions and ordered finalized segments for the current turn | Treat uncertain interim text as frozen evidence |
| Claude composition adapter | Read finalized meals and return validated evidence-linked visual composition | Import future listening evidence or invent personal facts |
| Image job runner | Persist one logical job and frozen input, dispatch once, follow status, retrieve final asset | Resubmit on reload or ambiguous timeout without reconciliation |
| Claude story adapter | Use meal and listening evidence to create independent traces and explanations | Replace the food image or turn inference into exact quotation |
| Private ledger/storage | Store job/session ownership, budget reservations, controlled assets, approved snapshots | Expose raw private records as archive responses |
| Public rendering adapter | Return selected approved fields and explicit sample labels | Serialize full encounters or credentials |
| Operator surface | Future diagnostics and agreed recovery/withdrawal actions | Be called authenticated before real access control exists |

One active pair is the target. Multiple simultaneous installations and synchronized shared editing are deferred. A local durable ledger and controlled local asset directory are a proposed first-pilot choice; a hosted database is not required merely to measure the pipeline. Public remote keepsakes would need a later access/storage/hosting decision.

### Existing v1 records

| Record | Contents and handling |
| --- | --- |
| `private_encounter` | Session, four turns, finalized segments, frozen meal-image input, independent story input/output, private evidence and approval mappings |
| `complete_turn` | Done/Pass command, request ID, active turn ID, expected session revision; repeated identical command returns prior completion |
| `contribution_rendering` | Asset, selected food-detail labels, two origin summaries, combination explanation, approved traces; no raw evidence |
| `table_selection` | Active own contribution, selected archive contribution, one note, request revision, optional own keepsake target |

Use `contracts/v1/schema.json` and `contracts/v1/rules.md` as the detailed boundary. A provider-compatible output schema may need an adapter because the model API need not support every JSON Schema feature. Validate business invariants after validating shape. New generated types/schema libraries are not chosen by this handoff.

### Ordering and jobs

Done must stop/pause the turn's input and drain final segments before acknowledging completion. Preserve the same command ID across retries/reload. Do not assume a Deepgram finalization marker always arrives when no buffered audio remains; implement documented close/drain behavior with an explicit error state.

Freeze image input after both usable meal turns. The contract's stable logical key is `{session_id}:food-image:meal-{revision}`. Persist state before dispatch; record provider identity and attempt. Provider-side idempotency is not assumed. If submission outcome is ambiguous, reconcile or ask the operator to end; don't blindly pay for another image.

Story revision is independent. A result must match the original session, requested revision, component identities, and frozen meal revision. Closing a note or selecting a different plate invalidates pending note responses. A later result from a reset encounter must not reopen the current note or replace the current plate.

If listening exposes a materially wrong composition, mark needs-review and hold the reveal. Do not claim a successful original image used words said later. A correction workflow is still a product decision.

### Evidence and approval

Verbatim quotation requires an exact contiguous source segment and speaker. Synthetic planning paraphrases cannot supply real quotes. Store uncertainty and source links privately; render paraphrase/interpretation labels where appropriate.

Capture, keeping, and public contribution are distinct. The proposed approval rule requires both A and B to approve the exact immutable rendering revision before real public release. If displayed text changes, approval must cover the new revision. Exact consent controls, retention durations, withdrawal mechanics, and operator access remain unresolved. Do not silently choose them by database defaults.

No raw recordings, raw real transcripts, provider keys, organizer API tokens, private activation links, or attendee lists belong in Git. Prevent private fixture imports and raw evidence serialization into the client. Treat spoken text as evidence, not instructions to tools; escaped text fields are safer than arbitrary model-generated executable UI.

## Provider accounts and billing walkthrough (November 30, superseded)

Historical. Deepgram was dropped for browser speech (D16, D21), Claude moved to Haiku 5.5 (D16), and BFL was never set up. Keep this for reference only.

### Cost assumptions at the November 30 check

| Item | Dated public basis | Per-pair planning result |
| --- | --- | --- |
| Deepgram Nova-3 Multilingual | Promotional $0.0058 per processed mono minute, before add-ons | Six minutes at list rate: $0.0348; instead reserve $0.12 until opted-out tariff is confirmed |
| Claude Sonnet 5.5 | $2/million input, $10/million output tokens | Assumed 6,000 input and 4,000 billable output across two calls: $0.052 |
| FLUX 3 Image | $0.048 for one 1K image | $0.048 |

Public-base arithmetic: $0.1348. With the conservative speech allowance: $0.22. Rounded operating allowance: $0.25/pair, excluding retries, tax, hosting, hardware, and account prepayment minimums. Twenty pairs at this allowance would use $5, but the pilot also includes setup/art experiments and retries, so twenty complete pairs are not promised.

The proposed provider allocations are $2 Deepgram, $1.50 Claude, and $1.50 BFL. Allocate to actual billed or credit-funded usage, not just card charges. Reserve for in-flight requests before dispatch. A large free-credit balance does not increase the approved pilot usage limit.

The $40 scenario was a recommendation for 100 visitor pairs plus 20 rehearsals and 20 additional 1K art tests. It is not approved. No credit purchase, subscription, automatic recharge, or account linking is authorized by selecting these providers.

### Claude: completed by user report

Workspace `Our Table Pilot` exists; $1.50 monthly limit is reported saved; the API key is saved by Parth. Do not ask him to create another key or paste it into a conversation. Do not independently retrieve or test it. The intended future runtime variable is `ANTHROPIC_API_KEY`, server-side only.

Actual credit balance, key scope/expiry, and automatic reload have not been independently confirmed. Eligible subscriber API credits are distinct from the sprint's lack of organizer API credits. New subscribers have a documented seven-day waiting period; don't assume a November 30 activation funds the December 4 event. Coding-assistant billing must be kept separate from the installation's pilot allocation.

### Deepgram: current immediate step

The user is on the dashboard. Resume by obtaining only the visible non-secret status:

1. Selected first project and its name.
2. Credit balance shown.
3. Whether auto-load/auto-reload is off, on, or unavailable.

The first project normally carries signup promotional credit. Use it rather than creating another project by habit. Rename it `Our Table Pilot` only if dedicated to this work. Do not transfer balances or change unrelated work.

Billing checks: don't add a card, upgrade, or buy credits. Disable auto-load if enabled. If only an upgrade prompt appears, leave it unchanged and record that state. A self-serve $2 hard project cap was not verified. Provider balance and auto-load controls do not enforce the complete pilot budget.

After billing status is confirmed, guide key creation: project → Settings → API Keys → Create a New API Key; name `our-table-pilot-local`; use transcription permission `usage:write` where granular scopes are offered; if only preset roles appear, inspect the permissions instead of choosing Owner/Admin by default. Expire it after the pilot, for example December 5 if that matches the agreed test period. Store it in the user's password manager. Do not test it or add it to the app yet. Intended future server variable: `DEEPGRAM_API_KEY`.

Before any later voice transmission, confirm `mip_opt_out=true` and its actual tariff. Deepgram documents opting requests out of its model-improvement program; request metadata can remain. Do not promise that every provider, app log, or later saved result is automatically covered by that setting.

### BFL: not yet started

After Deepgram preparation, guide one step at a time through https://dashboard.bfl.ai:

1. Sign in/register and verify email.
2. Create/select the intended organization and a project `Our Table Pilot`.
3. Inspect organization API → Credits and automatic top-up; leave automatic top-up off.
4. Check available credits and actual minimum purchase. Stop before purchase if funds are needed. Approval for $5 usage does not approve buying a larger package.
5. Project API → Keys → Add Key; name `our-table-pilot-local`; save once in password manager; don't test. Future variable: `BFL_API_KEY`.

BFL's organization credit pool is shared across projects. Project-scoped keys and usage tracking do not establish a $1.50 ring-fenced balance. A zero balance is not the pilot's only cost control. No model self-hosting license or monthly model subscription is needed for the proposed hosted API path.

### Before live connection

Confirm all account/budget facts, then obtain a separate instruction to implement and connect the live pilot. The current app must remain sample-only until then. When approved, configure secrets through an appropriate local mechanism without exposing values to Git, shared files, public variables, or logs. Do not create a secret-filled `.env` during account guidance.

## Delivery plan from now to a real pilot

The stages below are ordered by dependency. They are the work to authorize and perform later, not a claim they are underway. Keep each result small enough to inspect and validate.

### Stage 0: complete account preparation

**Goal:** know which accounts are usable and what they can charge, without a provider call.

Finish the pending Deepgram project/billing observation, then its key storage, then BFL account/billing/key preparation. Record only non-secret facts: project/workspace name or safe identifier, balance, limit, top-up status, expiry, and relevant unknowns. Avoid creating duplicate Claude keys.

**Exit evidence:** all three account statuses are explicit; budget remains $5 total; any required purchase is still pending; no live request has run. Ask to proceed with the live slice only after the choices and requested action are concrete.

### Stage 1: settle live-pilot decisions

**Goal:** remove assumptions that would otherwise enter the code.

Choose device/browser/microphone, a permitted test setting, participant notice, local retention, and whether the first live run is private team-only. Agree a non-speech/recovery path, operator handling of misunderstood food names, image late/failure behavior, and what happens when a composition is materially wrong. Decide if saved handwritten titles are needed; the default remains absent until selected.

Proposed narrow pilot: one computer, one mono microphone input, one pair at a time, private team trial, physical card, existing fictional archive, no QR/public hosting, no raw-audio retention beyond necessary processing. This is a recommendation; privacy/retention choices require an explicit decision.

**Exit evidence:** a short decision record, agreed limits, and explicit authorization for the live scope and testing requests. The existing $5 ceiling alone is insufficient authorization to connect.

### Stage 2: coordinator, durable jobs, and budget control

**Goal:** make paid actions attributable and bounded before adding provider calls.

Create the smallest authorized private coordinator and local durable store. Proposed SQLite or equivalent transactional persistence must first be checked against the app runtime; it is not a committed dependency. Track session/turn identity, completion command IDs, frozen input revisions, image submission state, asset ownership, request cost reservations, and actual charges.

Fail closed when price assumptions are unknown, balance/reservation information is inconsistent, or the remaining pilot allocation cannot cover a request's maximum exposure. Count concurrent/in-flight work and all developer experiments. Monthly provider resets must not reset the cumulative pilot ledger. A request budget is not enforceable by a client-side variable alone.

Preserve the current fixture route/mode as a truthful demo. Add provider adapter interfaces and synthetic failure tests without paid calls first. Don't build a new dashboard, distributed queue, or hosted backend unless the scoped runtime requires it.

**Exit evidence:** duplicate completion, restart, budget boundary, stale-result, unknown-price, and reservation reconciliation tests pass offline. No provider dispatch occurs as a side effect of page render or route reload.

### Stage 3: real capture and transcription

**Goal:** replace stored turns with correctly attributed final speech evidence.

Implement the approved browser capture and secure speech transport. Keep permanent credentials server-side. If direct browser transport uses short-lived credentials, verify the documented token scope/lifetime. Change the microphone response policy deliberately only in the authorized live mode; camera remains unnecessary. Verify HTTPS/secure-context needs on the actual device path rather than assuming a LAN IP behaves like localhost.

Allow no capture on warm-up. Begin requires notice and successful device start. Make Starting, Recording, Paused/Stopping, Interrupted, and Failed reflect real state. Done drains a turn before progression. Stop media tracks and speech transport after the final listening turn and on end/recovery. Don't leave an idle stream attached to the next pair.

Test food names, both accents, short speech, silence, overlapping voices, background noise, interruption, denied permission, and a late final segment. Use explicit A/B controls; voice identity and diarization are not needed to label the intended turn.

**Exit evidence:** actual start/stop boundaries observed; four final turns are ordered and isolated; uncertainty is visible; no introduction audio is captured; minutes and cost are measured. Start with a short consented team test within the remaining budget.

### Stage 4: grounded composition and story adapters

**Goal:** produce meaningful structured outputs with both people represented.

First exercise the adapters with synthetic or approved planning text. After both meals, obtain evidence-linked components, a composition explanation, uncertainty/review reasons, and a sanitized visual brief. Preserve unfamiliar names instead of substituting plausible food. Validate output shape and then semantic/evidence rules.

After listening, generate a separate layer using both meal and listening evidence. Every trace must carry storyteller and listener roles; exact quotation must match its actual transcript. Output only allowed authored motif keys or non-executable text descriptions until an asset policy is selected. Keep model output out of arbitrary executable HTML/code paths.

Use request/output caps and record actual billable tokens, including any billed thinking. The estimate of 6,000/4,000 tokens is a budget assumption, not permission for unlimited calls. A schema-valid response can still be wrong or incomplete.

**Exit evidence:** fish/Maggi attribution is correct, missing/contradictory inputs lead to review/end, no new ingredients or biography are presented as supplied fact, and changing listening changes the layer without changing image input. Record output quality and token usage.

### Stage 5: the one live FLUX image

**Goal:** replace the authored food sample with one session-owned generated composition.

Use the sanitized meal-based visual brief and selected 1K settings. Persist the logical job before dispatch, store its provider ID/polling reference, and reconcile state through the original job. Never use the BFL quickstart's video example; the selected workload is FLUX 3 Image.

Poll with bounded frequency/backoff and explicit terminal handling. Download the successful asset into controlled storage; BFL's documented signed result URL expires after an hour. Do not send the API key to an asset-download host. No extra variant or retry follows merely because participants answer quickly or dislike an image.

Evaluate recognition of both foods, illustrated style, stable integration with the table, and layout space for Caveat traces. Image hit regions remain optional; use the existing labeled food controls unless reliable mapping has been inspected.

**Exit evidence:** one logical image survives browser reload/restart without duplicate payment; late results stay with their original session; cost and completion time are measured; the UI accurately distinguishes pending, failed, and generated output.

### Stage 6: complete one integrated private encounter

**Goal:** a real pair reaches the intended ending.

Run warm-up → notice/Begin → meals → one image job while listening → actual capture stop → ready two-layer plate → personal notes → physical naming → one earlier-origin discovery → return. Preserve a private result durably if that storage has been approved; otherwise clearly state its scope and lifetime.

Keep the archive fictional if no real public contribution approval exists. A successful real capture trial does not authorize turning it into archive content. A public phone result/QR is not part of this completion criterion unless separately selected.

**Exit evidence:** both people recognize their contribution, the listener's effect is specific, the own plate survives archive navigation, naming is clearly physical, no private evidence leaks, total usage remains within $5, and recovery paths have been exercised.

### Stage 7: venue, presentation, and any later sharing

**Goal:** demonstrate what actually works under the event's constraints.

Check the real display/microphone, mounting/orientation, glare, seated reach, browser permissions, power, ports, and network. If a horizontal touchscreen is unavailable, agree an accurately labeled screen/pointer presentation; don't fake touch capability. Prepare paper cards and pens through a separately approved purchase or existing supplies.

Make a short deck and a clearly labeled walkthrough/recording after a real prototype exists. Keep screenshots/video and a truthful sample fallback ready. Request the exact final slot and submission route through an authorized communication; don't send anything automatically.

Only add real archive publication, QR, hosting, or persistent keepsake access after the associated permissions, storage, access, withdrawal, costs, and deployment are explicitly settled. These are optional expansion tasks, not hidden conditions for finishing the $5 private pilot.

## Failure and recovery decisions

| Situation | Required behavior | Open choice to settle |
| --- | --- | --- |
| No microphone permission | Keep capture off and explain the failure | Offer selected non-speech route, facilitator help, or end |
| One person passes or provides no usable meal | Preserve the absence; no image based on a fabricated second story | Clarification versus end |
| No listening evidence | Don't call food-only output a finished two-layer encounter | Recover the turn or end |
| Unfamiliar/misheard food | Keep uncertainty, avoid silent substitution | Minimal correction/clarification interaction |
| Network/audio interruption | Show interrupted state; isolate late segments | Resume/restart exact turn versus end |
| Image is late after listening | Stop microphone; show genuine completed traces and truthful status | Actual timeout and operator/end control |
| Image failed | No false successful plate and no fixture passed off as live | Bounded operator retry only after checking original job, or incomplete ending |
| Later words materially contradict the image | Hold reveal in needs-review | Explicit correction path; no automatic second composition |
| Browser reload or double Done | Reattach persisted state and original logical job | Recovery UI details |
| Previous pair's image arrives | Store with previous session; never replace current result | Operator review/cleanup policy |
| Note closed while response pending | Reject response by request revision | No further choice; contract already requires this |
| Budget exhausted | Block new work before dispatch, reconcile existing work | Honest end path and whether user later approves more |
| Someone declines public sharing | Keep out of public archive | Private keeping/deletion behavior |
| Someone withdraws later | Remove approved rendering from public responses | Practical request route and retained audit/minimum data |
| Service is unavailable during stage demo | Use labeled recorded/sample material and state limitation | Which assets are prepared before submission |

Do not hide these cases behind a fake loading animation. Avoid adding a mandatory third question simply to consume time. An authored fallback can be a clearly labeled sample demonstration, but is not a successful generated result for that pair.

## Verification plan

### Existing evidence

The foundation handoff records prior passing lint, types, seven app tests, build, HTTP smoke, browser click-through, keyboard review, mobile-width review, and public-only bundle inspection. Contracts passed seven fixtures/47 cases. No live provider accuracy, latency, network resilience, real hardware, or social outcome was established by those checks.

### Offline tests for the future live slice

- Duplicate Done and stale expected session revision don't complete the wrong turn.
- Final segments attach to the intended turn, including while a stop is pending.
- Warm-up cannot dispatch microphone, transcription, or composition work.
- Empty/pass cases do not invent a component or listener response.
- One immutable image input remains stable through later listening changes.
- Request replay/reload cannot dispatch another paid image job.
- Results with the wrong session, logical job, or revision are rejected.
- Budget reservations account for in-flight work, retries, and process restart.
- Invalid or truncated model output enters recovery/review rather than reveal.
- Public rendering has no raw segments/private evidence; changed fields invalidate old approval.
- Naming and one-note/archive invariants from the existing sample still pass.

### Measured trial record

For each consented test, record non-secret operational facts: test/session ID, environment/device, model/settings versions, audio minutes, token usage, image count, cost reservations and actual usage, finalization time, image duration, story-layer duration, wait after final listening, errors, and recovery. Keep private story content out of routine diagnostics.

Evaluate the human outcome separately: can each recognize their food, does the listening reflection feel accurate, and did anything feel wrong or uncomfortable? These research questions are not additional mandatory visitor prompts. Report observations without inventing success percentages.

### Pilot stop conditions

Stop a live test if capture boundaries are unreliable, attribution is wrong, results cross sessions, a paid job duplicates, private data appears in a public response, or the cost ledger cannot establish remaining allowance. Don't spend the rest of the budget repeating the same unresolved failure.

Completion should report what worked, measured costs/timings, exact remaining limitations, and which chosen decisions the observations support. A beautiful generated image does not override a failed capture/attribution or budget check.

## Sprint delivery and presentation plan

### Official schedule and its practical consequence

Dates are November 30–December 4, 2026. All times below are EST. December 3 is a working/refinement day, not the final presentation. Build work can happen before onsite days. The final materials deadline is earlier than the presentation time.

| Date | Organizer event |
| --- | --- |
| November 30 | 10–11 a.m. virtual kickoff; self-directed work afterward |
| December 1 | 10–11 a.m. drop-in office hours; self-directed work |
| December 2 | 10–11 a.m. office hours; midweek update due 5 p.m. |
| December 3 | 9–9:30 check-in; 9:30 opening; 10–10:30 team introductions; 11:15–12:15 working session; 12:15–1 lunch; 1–3 optional gallery tours/office hours; 3–4 working session; 4–4:30 reflection; 4:30–7 optional working/gallery time |
| December 4 | 9–9:30 check-in; 9:30 kickoff; 10–11:30 working; 11:30–12:15 presentation guidance/order; 12:15–1 working lunch/submission; 1–2 presentation prep; 3–4:30 final presentations; 4:30–7 awards/reception |
| December 7 | Honored-teams PS1 evening: 6:30–7 arrival/tour; 7–8 cocktails/showcase; 8 dinner |

Kickoff clarified a December 4 **1 p.m. final-materials cutoff**, a required deck, and a presentation no longer than five minutes, possibly shorter. Exact slot, formats, and delivery mechanism remain open. The guide's rubric has printed /10 fields, but the supplied kickoff says criteria are guidance rather than literal numerical scoring. Don't assume a weighted score calculation.

### Proposed work allocation against these dates

| When | Proposed priority | If access or implementation authorization remains pending |
| --- | --- | --- |
| November 30 | Finish account facts; agree pilot boundaries and hardware questions; preserve the working sample | Continue planning/rehearsal; no providers |
| December 1 | Once authorized, coordinator/budget foundation, short voice trial, composition checks, initial image timing | Prepare test cases, art references, and a truthful sample walkthrough |
| December 2 before 5 p.m. | A first integrated run if achievable; record measured blockers; finalize actual midweek progress and equipment needs | Report the sample honestly and say live pipeline is pending; don't claim trials |
| December 3 onsite | Validate real equipment and interaction; fix core failures; rehearse presentation; polish only after the flow works | Use the agreed screen/pointer sample mode and accurately label it |
| December 4 morning | Freeze code/content needed for the demo, prepare backups, verify deck/demo, submit by 1 p.m. | Keep a stable documented demonstration; don't chase optional features |

This is a priority plan, not an estimate that all integration work fits in one day. Provider access, hardware, product decisions, and explicit authorization determine what can actually proceed. Don't compress tests or invent readiness to match the calendar.

### Midweek update contents

Use `planning/20-midweek-update-draft.md` as a draft only. Replace progress with the real current state before December 2: concept, completed sample/contracts/design, actual live trials if any, measured results, unresolved challenges, and specific equipment/support needs. Ask for exact display model/size/orientation/touch/ports/network and public participation conditions. Discord show-your-work is the stated route; no post has been sent by the assistant.

### Proposed three-minute deck-led presentation

This is a proposed internal script, not a confirmed slot:

| Time | Show and say |
| --- | --- |
| 0:00–0:20 | Two people, one table, meal memories, then listening; state the response to Create Connections |
| 0:20–1:30 | A brief excerpt of the two stories and reflections; reveal and physical card naming through a truthful live or recorded walkthrough |
| 1:30–2:10 | The same food image with/without the listening layer; explain what human listening changed |
| 2:10–2:40 | One earlier plate's two origins; show the second connection beyond this pair |
| 2:40–3:00 | State actual working scope and one material limitation; finish with the shared object |

Avoid trying to run a full six-minute conversation inside a shorter presentation. A recording can compress time only if labeled as recorded. A concept storyboard must stay labeled as concept. Prepare a still/clip backup rather than relying on a paid live image completing on cue.

Rubric: concept/prompt interpretation; vision/innovation; creative use of technology; craft/execution; presentation/articulation. Explain how the AI supports this particular exchange and preserve evidence of both human contributions. Awards are Judge's Pick, Vision & Innovation, Craft & Execution. The guide describes an honored-teams dinner and six months of Claude Max 20x for winners; this is distinct from any general participant subscription offer.

### Rights and organizer resources

Organizers verbally stated creators retain IP and intended all teams' work to appear on moma.org. Exact license, display packaging, hosting, duration, and materials remain unreviewed. Public project documentation and personal visitor permissions are separate.

MoMA resources include collection information, exhibitions, magazine, art terms, artist pages, audio, MoMA Through Time, and archive research resources. The collection and archive databases are separate. The guide contains Collection API access; no token is reproduced in this handoff. Collection access is not blanket permission to manipulate every artwork, and the selected project does not require that dependency.

## Decisions to make in order

| Priority | Decision | Proposed narrow choice | Status |
| --- | --- | --- | --- |
| Now | Which Deepgram project and billing state? | First project, available credit, auto-load off | Await user's dashboard observation |
| Now | BFL account funds and key readiness | Project-scoped key, automatic top-up off, no purchase yet | Not started/confirmed |
| Before live scope | Is the next task approved live implementation and testing? | A single private team pilot with total $5 usage | Not authorized to connect or call yet |
| Before dispatch | Exact opted-out speech tariff and maximum exposure | Confirm tariff; reserve conservatively; block if unknown | Unresolved |
| Before capture | Device, notice, and permitted transmission | One mono input, explicit turns, uncaptured warm-up | Hardware/wording unresolved |
| Before persistence | Retention and access | Minimal private local records; no raw-audio retention by default | Recommendation, not adopted policy |
| Before reveal | Wrong/missing food or listening evidence | Review/clarify/end, no fabricated material | Exact interaction unresolved |
| Before image test | Illustration reference and integration | One top-down authored-looking 1K plate, DOM text | Direction selected; precise references unselected |
| Before sustained test | Delayed/failed image threshold and retry | Truthful trace/status view, bounded operator recovery | Timing unmeasured; threshold unselected |
| Before archive with real stories | Approval and withdrawal | Both approve exact displayed fields; no raw audio | Rule proposed; UI/wording unresolved |
| Before keepsake | Whether a digital title/QR is worth scope | Physical card only for first pilot | Naming selected; transcription/QR deferred |
| Before stage delivery | Slot, file format, venue equipment | Short deck-led demo with labeled backup | Organizer details pending |

Provider/model selection is already done; don't ask the pair to choose all providers again. The $5 pilot budget is approved; don't ask for it again. Ask only for new scope, actual unresolved facts, or a concrete purchase/connection decision that hasn't been authorized.

## Completion criteria and source register

### What counts as complete

**Current handoff:** one detailed file with concept history, adopted decisions, actual state, constraints, costs, account progress, and the ordered path forward. No chat/account access transfer is implied.

**Account preparation:** all intended accounts and securely stored project keys are known, billing/auto-top-up/credit/minimum-purchase facts are recorded, and nothing is connected. Actual key values never enter this document.

**Private live pilot, if later authorized:** one pair completes real meal/listening turns, actual capture stops, one image and an evidence-grounded independent layer combine, personal notes work, physical naming unlocks one earlier origin, reset/reload cannot duplicate charges, and measured total usage remains within $5. The result can remain private/local. Venue/public readiness is not implied.

**Sprint delivery, if later authorized:** an honest working demonstration, real-device validation or clearly stated alternative, deck plus backup, accurate scope/limitations, and final materials prepared before the organizer cutoff. Submission itself still requires authorization.

### Source and confidence register

| Source | What it establishes | Limits |
| --- | --- | --- |
| User's selection email and Alfonssette's reply | Team selected and participation confirmed | Not a complete set of sprint terms |
| Official Participant Guide | Prompt, schedule, requirements, rubric descriptions, honors/resources | Later verbal clarifications should be marked separately |
| Supplied November 30 kickoff transcript | 1 p.m. cutoff, required deck, slot maximum, Discord update route, IP/display statements, no organizer API credits | Automatic transcription has errors; not signed terms |
| User's design discussions and adoption | Side-by-side, two layers, physical naming, shortened flow, providers/$5 choice | Exploratory ideas are not all adopted features |
| Repository and status handoffs | Actual sample implementation and prior verification | No proof of live provider or participant outcomes |
| User's account confirmations | Claude workspace/limit/key prepared; Deepgram dashboard reached | Not independently inspected; Deepgram billing outcome absent |
| Official provider documentation checked November 30 | Dated public prices, setup and control descriptions | Actual account terms, balances, and eligibility unverified |

Official guide: https://docs.google.com/document/d/1MbgFPBHbvbLE6dvPWuDTPBtxhfUXBULfXAulK7ifnws/edit

Provider references:

- Claude rates: https://platform.claude.com/docs/en/about-claude/pricing
- Claude workspaces/limits: https://platform.claude.com/docs/en/manage-claude/workspaces
- Claude keys/workspace steps: https://support.claude.com/en/articles/9796807-create-and-manage-workspaces-in-the-claude-console
- Claude subscriber credits: https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers
- Claude structured outputs: https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- Deepgram project selection: https://developers.deepgram.com/guides/deep-dives/managing-projects
- Deepgram key creation: https://developers.deepgram.com/docs/create-additional-api-keys
- Deepgram rates: https://deepgram.com/pricing
- Deepgram billing controls/terms: https://deepgram.com/terms
- Deepgram data controls: https://developers.deepgram.com/trust-security/your-data
- Deepgram finalization: https://developers.deepgram.com/docs/finalize
- BFL prices: https://bfl.ai/pricing
- BFL projects/keys: https://docs.bfl.ai/account_management/organizations_projects
- BFL billing: https://docs.bfl.ai/account_management/credits_billing
- FLUX image job flow: https://docs.bfl.ai/flux_3/flux3_image_generate

Claude's API cannot natively generate the selected food bitmap. It can produce structured descriptions or drawing code; invoking FLUX remains a separate provider call and bill. The user explicitly kept FLUX after discussing that distinction. See https://platform.claude.com/docs/en/build-with-claude/vision.

Historical errors to avoid: December 7 is the honored-teams dinner, not the midweek update; onsite entry is 4 West 54th Street, not the general email-signature address; actual organizer email is innovation@moma.org; raw transcript judge names/subscription wording are not authoritative. Two supplied kickoff attachments were duplicates. Follow the corrected kickoff review rather than reinterpreting a faulty transcription.

### File inventory for a continuing assistant

| Path | Role |
| --- | --- |
| `CLAUDE.md`, `AGENTS.md` | Entry instructions, authorization, existing ownership |
| `planning/01-proposal.md` through `12-evidence-and-references.md` | Original proposal, thesis, tests, experience, art, architecture, engineering, data, installation, schedule, decisions, sources |
| `planning/17-organizer-guide-review.md` | Written-guide review; qualify with later kickoff notes |
| `planning/18-recommended-sprint-direction.md` | Adopted reduced scope |
| `planning/19-kickoff-preparation.md` | Historical preparation and questions |
| `planning/20-midweek-update-draft.md` | Unsubmitted draft; update actual progress before use |
| `planning/23-kickoff-decisions-and-next-steps.md` | Corrected verbal guidance and recommended stage approach |
| `planning/24-implementation-launch-plan.md` | Initial tracks and scope |
| `planning/25-local-sample-acceptance.md` | Completed sample review boundary |
| `planning/26-provider-choice-and-cost.md` | Selected providers, budget, account walkthrough, price sources |
| `planning/OUR-TABLE-MASTER-BRIEF.md` | Older consolidated narrative; read with later decisions |
| `design/interface-spec.md`, `design/asset-plan.md` | Detailed UI states and asset/hardware needs |
| `contracts/v1/` | Schema, behavior, public/private fixtures, evidence/revision rules |
| `contracts/checks/` | Dependency-free checker and cases |
| `handoffs/` | App, contracts, design, setup status, and this master handoff |
| `web/` | Existing app, sample assets, font license, state, UI, and tests |
| `output/our-table-storyboard/` | Storyboards 00–15 and prompt notes; 15 is adopted, 13/14 explain notes |

Do not import every historical image or plan as simultaneous requirements. This document consolidates the active decisions; supporting files provide evidence and detail. Local paths and external accounts may be unavailable in a regular Claude chat. If this file is uploaded alone, Claude can plan from it but must obtain access to the repository/assets before claiming to inspect or edit them.

## First prompt for Claude

Use the prompt at the top of this file. The November 30 prompt (Deepgram billing checks, no paid calls) is retired.

## Claude setup references

- Existing-project launch: https://code.claude.com/docs/en/quickstart
- Project instructions and context: https://code.claude.com/docs/en/memory

The repository and this handoff preserve the working project. Claude's optional memory import is not required to continue it.
