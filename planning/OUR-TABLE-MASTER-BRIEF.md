# Our Table · consolidated project brief


Organizer update, November 28: see the [official participant-guide review](17-organizer-guide-review.md). Final presentations are December 4, 3:00–4:30 p.m. EST; the midweek update is due December 2 at 5:00 p.m. Earlier unknowns are superseded where the guide answers them.

Parth and Alfonssette · MoMA × Anthropic Creative Sprint · Planning snapshot, November 27, 2026

This is the single read-through document for the project as currently discussed. It brings together the concept, experience, visual direction, technical plan, schedule, decisions, and references. It describes intentions and options; no application has been built, no API services configured, and no emails sent by this work. The linked subject files hold additional detail and historical decisions.

## Adopted sprint scope

One complete two-person encounter, followed by optional discovery of at least one earlier encounter. Keep side-by-side seating, an unrecorded warm-up, recorded meal memories and listening responses, one shared food image, a separate listening-driven story layer, one contextual note at a time, and naming on a physical card with a pen. Save completed contributions separately; use genuine consented prior contributions or explicitly labeled examples.

Food-image generation starts after both meal stories. Listening changes independently rendered phrases, explanations, source attribution, and a few grounded drawn motifs without automatically generating another food image. Stop recording after both listening responses. Use explicit turn completion for the first demonstration.

QR result access is secondary to the complete encounter. Broad food-history retrieval, restaurants/maps, public audio clips, generated 3D, multiple image variants, decorative QR engineering, and digital handwriting are deferred. A verified history note can demonstrate the optional layer without becoming a requirement for every dish.

Hardware, source permissions, generation-delay/retry details, and whether an operator transcribes the physical plate title into the digital keepsake remain open. No automatic handwriting capture or digital title transfer is promised. A six-minute core encounter is a provisional pacing target, not measured performance.

## Current decisions after kickoff

Read [the kickoff decision brief](23-kickoff-decisions-and-next-steps.md) first. The user-supplied November 30 transcript states a required deck, maximum-five-minute presentation (possibly shorter), Friday 1 p.m. submission cutoff, and Discord midweek route. Treat the rubric as guidance rather than literal /10 scoring. Creators retain IP per the organizers; all works are intended for moma.org display, with exact terms still to clarify. API credits are not offered; promised subscription details remain unverified. The proposed three-minute stage plan is separate from the adopted participant encounter and is not yet a team decision.

## 1. Project and thesis

Our Table is an illustrated digital dinner table for two people seated side by side. They share meal memories, tell each other what stayed with them, and receive one new shared plate. Their stories remain visible through ingredient explanations, short phrases, and hand-drawn objects grounded in what they said. The pair names the plate together. Afterward, they can explore earlier dishes and learn how other people's stories produced them.

The response to Create Connections has two stages: attention between the current pair, followed by an encounter with earlier contributors through their work. The plate is intended to be a meaningful object to keep or share. These are design intentions to evaluate, not proven outcomes.

The listening response matters because it lets a storyteller hear what another person noticed. The system supports this exchange by interpreting food details and composing artwork. It does not establish the meaning of a family memory or certify that two people feel connected.

See [proposal](01-proposal.md), [thesis](02-thesis.md), and [hypotheses](03-hypotheses-and-evaluation.md).

## 2. Physical and interaction direction

The screen is the horizontal table. Both people sit at the same edge, with two empty digital plate settings initially. The experience has no camera, participant account, participant-name form, or separate generated preview of each original meal. The only intended generated dish image is one finished shared composition.

A horizontal touchscreen is preferred but not confirmed available. The actual model must support its installation orientation, simultaneous touches, viewing angle, and mounting conditions. Projection remains an alternative needing its own interaction plan.

## 3. Current short flow

### Unrecorded warm-up

“What did you eat today?”

Each person answers briefly. Microphone stays off: no acquisition, streaming, transcription, or audio buffer. Natural introductions are fine, with no saved names. This is not an audio calibration. It is intended to make an ordinary spoken answer feel welcome.

Explain recording and saving, then offer Begin. The microphone starts only when the recorded meal-memory prompt is displayed and access succeeds. Show actual capture status.

### Recorded meal memory

“What's a meal that reminds you of someone?”

“Who were you with? What do you still remember — a smell, a texture, something somebody said?”

Both answer. The helper invites sensory and personal details without requiring deep disclosure. Allow passing or a simple story. After both turns finish, start one shared-dish image job.

### Recorded listening response

“What's one detail from their story that stayed with you? And why that one?”

Each says the answer out loud to their partner. Participants may turn toward each other while remaining side by side. Responses shape final explanations and annotations while the image is prepared. They do not automatically restart the image job.

### Reveal and inspect

At a conversational boundary, show the single shared plate. Invite ingredient taps to reveal origins and what the partner noticed. Include selected conversation phrases and small grounded motifs. Exact hit-region mapping is still a technical decision.

### Handwritten naming

“What would you name it?”

Agree together and write the plate name on a physical card using a pen. This is adopted for the sprint. Whether an operator transcribes the title into the digital result remains open; no automatic card digitization is promised. Caveat UI lettering is not a substitute for actual participant handwriting.

### Discover an earlier dish

Only after meeting and naming their own plate, invite swiping through earlier contributions. Suggested copy: “Choose another plate you'd like to share.” Whether the pair chooses one dish together or each person chooses one remains open.

When an earlier dish enters the viewing area, it tells its origin story. The pair's own result stays saved and retrievable. Automatic arrival versus a user-initiated first swipe is unresolved.

### Keep and finish

A small QR beside the plate can open its stable contribution-specific page. Keep the destination clear when browsing changes the selected plate. The code should not dominate the artwork. Decorative integration is an option requiring actual scanning tests; storyboard codes are placeholders.

Proposed closing copy:

“[Plate name] is on the table now. It didn't exist before you sat down, and neither of you would have made it alone.”

This does not imply public publication. The wording avoids assuming that the encounter lasted an hour.

See [the experience specification](04-experience.md).

## 4. Earlier plates need stories

The archive should not present anonymous food pictures alone. Each selected contribution should show a short approved account of its origin: the food or detail from A, the food or detail from B, and how these became the shared composition. Include a useful listener response when approved. Creator names are not required.

Public summaries and fragments need permission covering those fields. They cannot expose full private transcripts by default. Do not fabricate earlier creators' stories, their names, or their presence in the room.

Exploration follows naming so the pair first meets its own result. This is an intentional sequence, with its effect still to be tested. Ingredient inspection of the current plate can happen before naming; browsing other groups' plates comes afterward.

Keep chronological records even if the visual surface loops. Decide wraparound, swipe direction, return-to-current control, selection count, and simultaneous-gesture behavior. Empty archive and any labeled example contributions also need a plan.

## 5. A conversation-rich visual surface

The latest preference is busy and hand-drawn: food, meaningful phrases, differences between the stories, and small everyday objects mentioned by the participants. If a person says they rode a bicycle to a grandmother's home, a bicycle could appear. This is a hypothetical example and must not become an invented fact in the fish/Maggi story.

Each motif needs a source and speaker. Distinguish quoted words from a paraphrase. Select fragments rather than printing the entire transcript. Keep the plate legible, the explanation readable, and the recording state, navigation, and QR clear.

Use one coherent 2D illustration style rather than unrelated reference styles averaged together. The exact palette, texture, and reference set remain to be chosen. The tablecloth should feel continuous and accumulated rather than a menu or repeated card grid.

Caveat is the current handwritten type direction for short large text, with readability to test. Generated storyboards approximate its appearance; they are not verified font-file typesetting. Participant naming uses their handwriting. Flora remains an unassessed creative-tool candidate, not an adopted runtime dependency.

See [art direction](05-art-direction.md).

## 6. Personal example: fish and vegetable Maggi

Alfonssette described her father's fried fish in coconut–tomato sauce. He went into business while wishing to be a chef and continued experimenting with meals for his family. Parth noticed how that part of him stayed alive through family cooking.

Parth described his mother's vegetable Maggi as a way she cared for him by feeding him well, even when others found the combination unusual. Alfonssette noticed that the care stayed with him. The particular vegetables were not specified.

The proposed shared plate is vegetable Maggi, crisp fish, and coconut–tomato sauce. It is a new composition, not a reconstruction of either family's actual plate or a tested recipe. No additional cultural identity is assigned to it. Listening responses ground the explanations rather than generating arbitrary food symbolism.

The unrecorded food-today answers and final handwritten name have not been supplied. Do not invent them as participant facts. The earlier habichuelas con dulce / patra example supplies foods only, with no family histories; separate sweet and savory portions remain a possible study.

## 7. AI timing and unresolved failure behavior

The image starts after both meal stories. Later listening responses cannot retroactively become its inputs. They affect text or independently rendered annotations. Story objects known before submission may enter the image prompt; later motifs need a separate layer if included.

Reveal when the image is ready and the conversation reaches a boundary. If it is late, the next action still needs a decision. The earlier “If you served your meal to your partner, what would you want them to notice first?” is deferred beyond the reduced sprint flow. Do not silently add it or repeat filler.

A completed authored composition is an unselected fallback. The plan must settle delay and failure behavior before an implementation can promise a finished result. Also decide what happens when a listening answer exposes a materially wrong composition. Do not automatically generate multiple revised images.

## 8. Proposed architecture and software

One hosted web application would provide the table, a phone keepsake page, and a protected operator page. Browser responsibilities: touch, rendering, recording state, local audio capture, captions, navigation. Server responsibilities: access to providers, grounded interpretation, image job tracking, validation, persistence, and publication control.

Candidates, not commitments:

| Role | Candidate or open choice |
| --- | --- |
| Web application | Next.js, React, TypeScript |
| Illustration and touch | SVG/CSS, possibly Canvas; image hotspots unresolved |
| Transcription | Deepgram, pending food-name and noisy-room testing |
| Interpretation | Claude API, model and credits unresolved |
| Generated image | Provider to select; fal.ai is one candidate |
| Records and assets | Supabase Postgres and Storage |
| Hosting | Vercel candidate; transport and runtime constraints to verify |
| Version history | Existing Git repository; shared remote undecided |

Capture requires browser permission and a secure context. Permanent provider secrets stay on the server. Audio transport, supported codec, temporary credentials or relay, and reconnection are technical investigations rather than settled choices.

Every asynchronous result must carry its session and input revision. A late image updates its original contribution, never the next pair's session. Deduplicate paid submissions. A generated bitmap does not provide reliable clickable ingredient boundaries automatically.

Keep active contribution, selected archive item, and QR target distinct. Archive selection should return approved origin-story fields, not private transcripts. Do not let a swipe discard the pair's result.

See [architecture](06-architecture.md) and [engineering](07-engineering-plan.md).

## 9. Data, permissions, and control

Conceptual records cover sessions, A/B participant slots, turns, finalized transcript segments, source details, listener responses, compositions, jobs, assets, contributions, and keepsake access. Possible additions cover approved origin summaries and source-grounded motifs. These are planning records, not created database tables.

No participant identity is required. Public archive approval must cover story summaries, quotations, and motifs as well as artwork. Private keepsake access and public contribution remain separate. Proposed publication rule: agreement from both people.

Raw audio retention is not adopted. The supplied idea of selecting among three recorded voice clips is deferred and cannot be treated as permission to store or publish speech. Capture stops after both listening responses under the adopted scope. Handwriting and browsing should not silently extend recording.

Retention periods, withdrawal, public wording, provider handling, and card storage remain open. A keepsake URL may be forwarded; do not imply that an unlisted link identifies its owner.

See [data and AI](08-data-and-ai.md).

## 10. Installation and operations

Preferred needs: supported horizontal touchscreen and frame, computer, microphone, two side-by-side seats, actual video and touch cables, power, internet, test phone, and protected operator access. Do not assume a regular monitor can safely be mounted face-up. Check manufacturer specifications and actual room conditions.

Test noise, coverage from both seats, reach, glare, touch mapping, captions, and browser permission. An operator needs a microphone test outside visitor capture, job status, reset, and a way to hide or withdraw contributions. Venue setup time and audience remain unconfirmed.

See [installation](09-installation-and-operations.md).

## 11. Schedule and organizer unknowns

| Date, 2026 | Day | Evidence and status |
| --- | --- | --- |
| November 30 | Monday | Virtual kickoff confirmed in acceptance email. Start of recovered virtual working window. |
| December 1 | Tuesday | Within the recovered virtual working window. |
| December 2 | Wednesday | Within the recovered virtual working window; no confirmed onsite requirement. |
| December 3 | Thursday | Required onsite attendance confirmed in acceptance email. |
| December 4 | Friday | Required onsite attendance confirmed in acceptance email. |

November 29 is Sunday. The onsite dates are December 3–4, not December 2–4 and not Friday–Saturday. The official guide confirms working sessions December 3 and final presentations December 4, 3:00–4:30 p.m. EST. Friday project submission is scheduled during 12:15–1:00 p.m. working lunch; exact cutoff and submission route remain open. Public access and presentation length per team remain unconfirmed.

Ask organizers about presentation timing, arrival readiness, virtual expectations, advance work, proposal changes, audience, interaction time, hardware, setup, API credits, external tools, ownership, documentation, and collection-image use. Parth sent the questions November 27 at 5:27 p.m. EST; MoMA replied at 7:57 p.m. EST with the official guide. The assistant did not send these messages. Ask only the unresolved questions rather than resending the full set.

See [sprint and continuity](10-sprint-and-continuity.md).

## 12. Scope and continuity

Protect the short human exchange, one recognizable shared plate, grounded explanation, and clear completion. Archive storytelling is part of the desired connection to other contributors, but its first-demo breadth must be chosen. Keep restaurant discovery, remote sessions, 3D generation, complex projection, email delivery, and public audio outside the committed first demonstration.

Restaurant discovery may later point toward verified menus for an original or related dish in New York, New Jersey, or elsewhere. It cannot assert that the new generated combination is served there. The spoken estimate of local availability is unsupported.

The pair discussed roughly six months of continued access. Choose between preserving existing work and accepting new sessions: they have different costs and maintenance needs. No provider prices, funding, spending ceiling, or maintenance owner are confirmed. Claude subscription access should not be assumed to include API credits.

## 13. Decisions to make next

1. Confirm hardware and demonstration/presentation conditions with organizers.
2. Choose the exact short flow duration and explicit turn-completion interaction.
3. Decide delay/failure behavior without adding a long question sequence.
4. Select the illustration reference set and how motifs and clickable ingredients coexist with one generated image.
5. With physical naming adopted, decide digital-title transcription and keepsake contents.
6. Define the short origin-story format and the publication approval covering it.
7. Decide archive entry behavior, selection count, and which plate a QR targets.
8. Confirm the recording stop point, data retention, and withdrawal route.
9. Assign creator responsibilities and a budget/maintenance boundary.

Evaluation should investigate recognizable contributions, whether listening feels accurate, conversational pace, readable density, motif grounding, archive comprehension, touch accuracy, and successful keepsake access. Do not claim outcomes before testing.

See [decisions and questions](11-decisions-and-questions.md).

## 14. Storyboards and references

Current visual: [storyboard 12](../output/our-table-storyboard/12-conversation-traces-and-origins-storyboard.png), with [prompt and notes](../output/our-table-storyboard/conversation-traces-and-origins-prompt.md). It includes conversation motifs and an illustrative earlier-dish origin story. Physical card naming and stopping capture after listening are now adopted planning choices, not implementation evidence. The QR is a placeholder.

Earlier [storyboard 10](../output/our-table-storyboard/10-side-by-side-storyboard.png) and [storyboard 09](../output/our-table-storyboard/09-screen-table-storyboard.png) preserve previous decisions. [Tablecloth study 08](../output/our-table-storyboard/08-shared-table-v2.png) explores a continuous surface. Existing ZIP archives do not contain all latest images.

Sprint evidence:

- Acceptance email pasted by the user: selected team, November 30 kickoff, required December 3–4 attendance, and Alfonssette's confirmation reply.
- [Recovered original brief image](../moma-anthropic-original-brief-preview.png).
- [Steven Goss's LinkedIn announcement](https://www.linkedin.com/posts/steven-goss-a8963641_the-talented-digital-team-at-the-museum-of-share-7524953927700791296-FdP0/). Earlier research did not inspect every repost successfully.

Visual references:

- [Caveat specimen](https://fonts.google.com/specimen/Caveat) and [official description](https://github.com/google/fonts/blob/main/ofl/caveat/DESCRIPTION.en_us.html).
- [Playwrite IT Moderna](https://fonts.google.com/specimen/Playwrite+IT+Moderna), comparison candidate only.
- [Supplied decorative QR reference](references/decorative-qr-reference.png), with source rights and scan validity unverified.

Technical references previously consulted:

- [Next.js](https://nextjs.org/docs/app/getting-started).
- [Deepgram live audio](https://developers.deepgram.com/reference/speech-to-text/listen-streaming).
- [Supabase architecture](https://supabase.com/docs/guides/getting-started/architecture) and [Storage](https://supabase.com/docs/guides/storage).
- [Browser microphone access](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).
- [Multitouch](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Multi-touch_interaction).
- [Claude structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
- [fal queue submission](https://fal.ai/docs/api-reference/inference-api/queue/submit-path).

Food references and supplied transcript paths appear in [the evidence register](12-evidence-and-references.md). General food sources cannot establish either family's specific recipe. Participant terms, art permissions, and hardware have not been confirmed by a public form or full contract.

## Optional food history · proposed

Keep a participant's personal food memory separate from a food's documented history. After the shared reveal, tapping an ingredient opens its personal story first; “About this food” switches the same note area to short sourced history. One note at a time, dismissible; no automatic history text over the recorded conversation. Availability earlier in the exchange remains an open design choice.

Example: Julius Maggi developed the brand's early products in Switzerland ([official history](https://www.goodnes.com/maggi/about/)); MAGGI's India site dates its noodles launch to 1983 ([India journey](https://www.maggi.in/en/from-our-kitchen/)). Brand history is not evidence that Julius invented these instant noodles. The remembered family preparation is another distinct layer.

The coconut–tomato fish ingredients do not identify a particular regional dish or establish a single origin. Ask for a name or context, or leave history unavailable. Do not invent a birthplace or turn a broad tradition into a single-inventor claim. History is proposed, must remain brief, and must not delay the central result or replace earlier contributors' personal origin stories. No history UI has been built.

### Note opening and navigation

This is the current proposed interaction, shown in [UI mockup 13](../output/our-table-storyboard/13-plate-personal-story-and-food-history.png). It is a static concept, not implemented behavior.

| Action | Visible result |
| --- | --- |
| Before selection | Shared plate and conversation traces remain visible; the note area is quiet. |
| Tap an ingredient | Select that ingredient and open its personal origin plus the partner's noticed detail in one reserved area beside the plate. |
| About this food | Replace that same note's contents with a short historical account and source links. Do not stack another note or cover the food. |
| Back to the story | Restore the personal note for the same selected ingredient. |
| Close | Dismiss the note and clear ingredient selection, returning to the unobstructed plate. Session and saved result stay intact. |
| Tap another ingredient | Reuse the note area and open the new ingredient's personal story first, even if history was previously open. |

Keep the plate's size and position, the small contribution-specific QR, and navigation controls stable across these states. Selection and a subtle connector identify which food the note belongs to. Personal information uses approved fields; history has separate sources. If trustworthy history is unavailable, keep the personal story usable and do not invent an origin. Exact unavailable-state copy and simultaneous-touch resolution remain open. History opens on demand after reveal in this proposal, not automatically during recorded dialogue. The mockup approximates Caveat; its QR and controls are illustrative.

## Organizer requirements now confirmed

The [official-guide review](17-organizer-guide-review.md) provides the full schedule and source link. Kickoff is November 30 at 10:00 a.m. EST; midweek update is due December 2 at 5:00 p.m.; project submission is scheduled December 4 during 12:15–1:00 p.m.; final presentations are December 4, 3:00–4:30 p.m. Onsite entrance is 4 West 54th Street. No collection connection is required. Judging covers concept, innovation, creative technology use, craft, and presentation. Six months of Claude Max 20x is a winner benefit, not confirmed general API credit.

The [earlier-dish UI study](../output/our-table-storyboard/14-earlier-dish-two-origin-stories-ui.png) shows selecting a plate, opening its overview, then viewing both approved source stories in the same adjacent note. Close dismisses the note; Plate overview returns to overview; Back to our plate restores the current pair’s result. No application was built.
