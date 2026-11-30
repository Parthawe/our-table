# Architecture

Adopted November 28, 2026: reduced sprint scope, two-layer plate, and physical handwritten naming. Planning only; no implementation authorized. See [adopted direction](18-recommended-sprint-direction.md) for scope precedence.

Status: proposed architecture. No system has been implemented. Vendor choices remain provisional.

## System shape

One hosted web application has three views: the shared table, a phone keepsake page, and a private operator page. A server coordinates transcription access, structured interpretation, image jobs, persistence, and publication.

The browser handles touch, captions, local animation, and microphone capture. External services handle speech transcription, language interpretation, and optional image generation. Persistent records connect every result to its original session.

## Components and responsibilities

| Component | Responsibility | Boundary |
| --- | --- | --- |
| Table client | Two initial plate settings readable from the same side, active turn, touch, one shared result, swipeable tablecloth. | No permanent provider secrets. No publication based solely on a timeout. |
| Audio adapter | Start and stop capture, send supported audio, expose status. | No capture, streaming, or buffering during introductions. Start only after Begin with the meal-memory prompt displayed; indicate actual capture state. |
| Session coordinator | Advance explicit stages, finalize turns, freeze inputs for jobs. | Session IDs and revisions travel with all work. |
| Interpretation service | Extract foods and evidence, propose composition, produce explanations. | Validate structured output; generated interpretation is untrusted input. |
| Image adapter | Submit, track, retry, and retrieve generated artwork. | Never attach output to whichever session happens to be active. |
| Scene renderer | Display the single shared artwork, planned hit regions, and same-direction text. | Pre-reveal and failure presentation remain to be designed. |
| Persistence | Store sessions, turn segments, jobs, contributions, assets, and access states. | Public readers receive only published fields. |
| Keepsake view | Stable result URL and a proposed downloadable image. | Link access and publication are separate permissions. |
| Operator view | Microphone test, job status, reset, retry, hide, and deletion workflow. | Authenticated access; never expose administrative credentials on the table. |

## Candidate tools

| Need | Candidate | Selection condition |
| --- | --- | --- |
| Web application | Next.js, React, TypeScript | Familiarity and a short path to the three views. [Documentation](https://nextjs.org/docs/app/getting-started). |
| Illustrated scene | SVG and CSS; Canvas if needed for archive scale | Touch geometry and visual quality should decide. |
| Speech transcription | Deepgram live audio API | Test food names, accents, venue noise, and reconnect behavior. [Documentation](https://developers.deepgram.com/reference/speech-to-text/listen-streaming). |
| Interpretation | Claude API | Test grounding and supported structured output for the selected model. Model and API access remain open. |
| Generated illustration | Image provider to be selected; fal.ai is a candidate | Match art direction, latency, cost, asset delivery, and asynchronous job support. |
| Records and assets | Supabase Postgres and Storage | Suitable access controls and storage lifecycle. [Architecture](https://supabase.com/docs/guides/getting-started/architecture). |
| Hosting | Vercel as a candidate | Check current runtime constraints against the selected audio transport and job strategy. |
| Version history | GitHub or the existing Git repository | Repository location and sharing remain to be agreed. |

Avoid choosing versions, paid plans, or a WebSocket hosting strategy until the transport investigation. Browser microphone access requires a secure context and permission; see [getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

## End-to-end sequence

1. Establish a session ID and participant slots A and B, without name registration. Show the unrecorded “What did you eat today?” icebreaker with microphone off and no audio buffer.
2. After the notice and Begin, display the meal-memory prompt and initiate permitted capture. Mark Recording only after capture succeeds.
3. Render provisional captions; save finalized segments with turn and sequence information.
4. After both meal stories finish, freeze story revision 1, propose a composition, and submit an image job with that revision.
5. Collect both listening responses while the image job runs. Update grounded explanations using their finalized content.
6. Use listening responses and optional generation-time details for annotations without submitting another image. If later evidence invalidates the composition, flag the error; a correction path is unresolved. Session revisions still protect against stale results.
7. After both listening responses, reveal when ready at a conversational boundary. The prior generation-delay question is now unselected; delay and failure behavior remain unresolved under the shorter flow.
8. Offer “What would you name it?” for the pair to write by hand on a card. Physical card and pen are adopted; optional digital-title transcription is undecided. After naming, offer optional discovery of one earlier plate. Publish only through the agreed contribution action.
9. Stop capture before archive browsing, show the closing copy, and allow archive exploration or explicit reset. Proposed capture stop is after listening; handwriting is preferred for naming, with the stop boundary still to confirm.

## Independent state tracks

Conversation stages: idle, introduction/notice with microphone off, story A, story B, reflection A, reflection B, unselected delay behavior, reveal, ingredient exploration, handwritten plate naming, proposed archive selection, completion. Capture also has explicit stopped, starting, active, interrupted, and failed states.

Image jobs independently move through not requested, queued, running, succeeded, failed, or superseded. Publication independently remains private, eligible for publication, published, or withdrawn. A finished image never advances the conversation on its own.

## Timing and failure rules

The current direction generates one final shared dish image per successful session. Initial plate settings do not require generated images, and individual meal previews are excluded. A failed request may need a bounded retry policy, but no automatic alternate compositions or revised images are authorized by this plan. The presentation for a delayed or failed image remains unresolved; an authored fallback is an option to evaluate.

Use a job record with session ID, input revision, provider reference, attempt count, state, and resulting asset. Polling or callbacks are implementation options to investigate. Persist enough state that a page reload does not submit a duplicate paid job.

Chronology uses a documented contribution timestamp or assigned order, not image completion time. Late artwork belongs to its original contribution. Keep a revealed result stable; revisions of the image are outside the current one-image direction and require a separate decision.

## Clickable ingredients

A generated bitmap does not provide reliable ingredient boundaries. The generated image is the planned primary shared dish artwork. Ingredient hit regions therefore require an inspected mapping or another reliable method; independent authored ingredient objects are an alternative to assess, not a selected replacement. Do not promise accurate image tapping before this is resolved.

## Scale

One active pair and one operator are the initial target. The tablecloth can load contributions in sections and show simplified distant objects. Multiple simultaneous installations and real-time synchronization are deferred.

## Shared result and archive navigation

Keep the active contribution ID separate from the currently browsed contribution ID. Swiping an earlier plate into the shared viewing area changes the selected archive item, never the saved current contribution. Preserve chronological ordering even if the eventual presentation loops; loop mechanics are open. A keepsake QR must resolve to the intended contribution and remain clear when browsing changes the selected plate.

## Latest short-flow alignment

The unrecorded food-today icebreaker precedes Begin. The meal-memory and listening prompts are the agreed recorded turns. The loop-closing question is dropped. Capture stops after listening. Handwritten plate naming replaces the typed-name recommendation; physical card and pen are adopted; optional digital-title transcription remains open. Optional discovery of an earlier plate after naming is within the adopted scope. Voice-clip playback and public audio are deferred and require a separate retention/access design if adopted.

## Origin stories and conversation motifs

Separate the original active contribution from the archive selection. Only unlock earlier-plate browsing after the current result has been named. Selection loads an approved origin-story view: source A, source B, the composition relationship, and any approved listener detail. Do not fetch raw private transcripts into the public archive client.

Represent story motifs with source references and asset/text type. Meal-story motifs may enter the single image prompt; later listener details need an independent text or illustration layer so they do not require another generated dish. Exact compositing and motif assets remain unselected. Late updates must still belong to their session and revision.

## Ingredient-note state · planning contract

Proposed note states: closed, personal(selected ingredient), history(selected ingredient). Ingredient tap opens personal; About this food moves to history; Back returns to personal; Close clears selection and closes. Selecting another ingredient resets to that ingredient's personal story. These are planned states, not application code.

Keep note selection separate from active session, archive selection, and image jobs. Opening a note must not start audio, regenerate artwork, move the plate, or change the QR destination. Personal content comes from approved story fields; history comes from a separately sourced record. Async note results must match the selected contribution and ingredient, so stale text cannot overwrite a newer selection. Exact missing-history and simultaneous-touch behavior remain open.

## Earlier-dish note state

Proposed archive states: browsing, selected overview, selected two-story origin. Active contribution and selected archive contribution remain separate. Tap opens overview; Meet the two stories opens origin in the same note; Plate overview returns to overview; Close clears only the note; Back to our plate restores the active saved result. A new archive selection invalidates old note requests. Do not expose private raw transcripts. Mockup 14 depicts this proposal; no state machine has been implemented.

## Adopted two-layer architecture

Treat foodImage and storyLayer as separate outputs. Food composition uses the finalized meal-story revision and starts one image job after both stories. The story-layer revision uses finalized listening responses with source evidence and can update text, explanations, attribution, and authored motif placement without changing the image asset. Final presentation combines the two. Do not claim later listening was used by an earlier image prompt.

Explicit turn completion and capture stopping after listening are adopted. The name lives on a physical card for the sprint. No digital handwriting input, stroke storage, card OCR, or automatic title transfer is required. Optional operator title transcription is an unresolved workflow, not assumed behavior.

Minimum future demonstration covers one complete pair and one prior-origin discovery, with a small consented archive or labeled examples. QR is secondary; broad history, maps, public audio, 3D, and image variants are deferred. The proposed late-image state can display genuine story traces plus status; exact timeout/retry policy remains open. None of these components has been built.
