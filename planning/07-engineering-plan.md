# Engineering plan

Adopted November 28, 2026: reduced sprint scope, two-layer plate, and physical handwritten naming. Planning only; no implementation authorized. See [adopted direction](18-recommended-sprint-direction.md) for scope precedence.

This document defines possible future work. It does not authorize implementation.

## Technical investigations before committing the stack

| Investigation | Question to resolve | Evidence needed |
| --- | --- | --- |
| Horizontal hardware | Does the actual display support the intended installation and simultaneous touches? | Model documentation and hands-on test with both participants. |
| Audio | Can a shared microphone capture both voices in expected conditions? | Recordings and transcripts from both seats, including overlap and background speech. |
| Transcription | Are food names and story details usable? | Compare finalized transcript against consented source speech; document errors. |
| Generation timing | Can the image finish during the listening exchange? | Timed runs with short and long responses; include failed jobs. |
| Illustration | Can one visual language handle both example pairs? | Comparable compositions with both contributions recognizable. |
| Touch regions | Can participants reliably inspect each ingredient? | Actual rendered positions and simultaneous-touch checks. |
| Transport | How does audio reach the transcription provider securely? | Document supported codec, temporary credentials or relay, reconnect behavior, and hosting constraints. |
| Persistence | Can a reload recover without duplicate jobs or mixed sessions? | A deliberately interrupted session with a clear recovery result. |

## Proposed work packages

| Package | Deliverable | Acceptance criterion |
| --- | --- | --- |
| E1 Session flow | Two initial settings for side-by-side seating and explicit stage controls using sample content. | Both seats can complete every stage; previous session input cannot leak into a new session. |
| E2 Capture | Unrecorded introduction, start at the meal-memory prompt, status, stop, and failure recovery. | No microphone acquisition, stream, transcription, or buffer during introductions; after Begin, capture starts with the meal-memory prompt and the indicator reflects actual state. Completion and reset release the microphone. |
| E3 Transcript | Finalized, ordered, attributed segments. | Duplicate delivery does not duplicate story content; interim text can change without corrupting saved evidence. |
| E4 Interpretation | Grounded meal extraction and shared proposal. | Both contributors are represented; unsupported personal meanings are rejected or labeled as interpretation. |
| E5 Visual result | One generated final shared dish image; no generated individual previews. | A single successful image belongs to the right session; agreed delay/failure behavior works without repeated filler or automatic regeneration. |
| E6 Exploration | Ingredient explanations, shared plate naming, proposed archive selection, and closing copy. | Touch opens the intended explanation for the person interacting; both people can explore. |
| E7 Continuity | Stored contribution and stable keepsake route. | Phone opens the intended plate; private content does not appear in the public table. |
| E8 Archive | Chronological tablecloth with swipe instruction, selected item, and a retrievable current plate. | Image completion order cannot reorder encounters; distant entries do not prevent active touch response. |
| E9 Operations | Protected operator tools and restart behavior. | Operator can diagnose a failed session and begin another without exposing private content. |

Suggested dependency order: E1, E2, E3, E4, E5, E6, E7, E8, E9. Basic operator recovery should accompany every package rather than wait until the end.

## Engineering rules to carry into implementation

- Treat all asynchronous results as belonging to a specific session and revision.
- Make paid job submission idempotent and bound retries.
- Validate AI output against a schema and content constraints before rendering.
- Treat visitor text as data, including text that resembles instructions.
- Keep permanent credentials on the server; investigate short-lived browser access where supported.
- Save publication state independently from whether an asset exists.
- Keep microphone access independent from archive browsing.
- Use explicit status for slow or failed work; never imply success before persistence finishes.

## Meaningful verification

Future checks should exercise session reset during an active job, duplicate provider callbacks, reconnection, a stale image, microphone refusal, simultaneous touches, and private versus published access. Use the two food pairs for visual and grounding checks.

Run an end-to-end rehearsal with the real screen, microphone, browser, network, lighting, and operator. A laptop demonstration alone cannot validate the installation.

## Deferred engineering

Custom 3D generation, account systems, emailed keepsakes, restaurant APIs, multiple live tables, and automatic presence detection remain outside the proposed first build.

## Latest planning changes to investigate before engineering

Replace introduction-only opening with the unrecorded food-today icebreaker. Adopt the experience file's semantic prompt names rather than old storyboard numbering. Physical handwritten naming is adopted and requires no digital input implementation. Extra generation-delay questions are deferred; optional archive discovery is within the adopted scope. Voice-clip extraction and playback are deferred; do not add an audio-retention dependency for them.

## Later planning requirements from origin-story browsing

Future archive work must distinguish browsing lock state, selected earlier contribution, and the current pair's result. Define the short approved origin-story payload before implementing it. Conversation motifs need grounding and quote/paraphrase attribution before asset generation or placement. Test readable density, stale session isolation, and publication visibility. No engineering work is authorized by these additions.

## Planned checks for personal and historical notes

Verify personal story opens first; history replaces the same note; Back restores the same ingredient's story; Close clears selection; another ingredient always starts with personal content. Check plate and QR positions stay stable and no audio capture or image job is started by these actions. Test fast repeated taps, missing history, stale note responses, and source-link targets. Public story fields must remain permission-filtered. Static mockup 13 establishes proposed behavior only; none of these tests has run against an application.

## Archive story checks to plan

Verify browsing is gated until after naming, both source stories fit one note beside the selected dish, and Close, Plate overview, and Back to our plate have distinct outcomes. Test quick selection changes so an earlier request cannot put the wrong stories beside a dish. The sample prior memories are fictional and must not be mistaken for real archived records. These are future verification requirements.

## Adopted scope priorities and acceptance checks

Future implementation order: explicit short encounter and capture boundaries; meal-story extraction and one image job; independently rendered listening-driven story layer; reveal and one-note inspection; physical naming handoff; saving the contribution and one earlier-story discovery; then QR if the core works.

Digital handwriting, general food-history retrieval, restaurants/maps, public voice clips, generated 3D, decorative QR work, and automatic dish variants are outside first-demo acceptance. A verified optional history sample does not become a coverage requirement.

A meaningful future check changes a listening response while holding the food stories constant: the selected story traces and explanations must change without a new food-image job. Check physical naming requires no keyboard or automatic digitization. Verify recording stops before reveal inspection and naming. Delay failure remains a limitation to test, not a passed capability.

## Presentation constraint from kickoff

Plan a separate, short screen-based deck presentation for a seated auditorium audience; a full six-minute live encounter cannot fit the announced maximum-five-minute slot. A future recorded walkthrough or stills are presentation options, not existing artifacts. Keep exact export formats and the theater-computer setup open until confirmed. Budget no automatic API entitlement from a Claude subscription. No build is authorized by the transcript.
