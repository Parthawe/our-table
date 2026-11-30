# Data, AI, and participant control

Adopted November 28, 2026: reduced sprint scope, two-layer plate, and physical handwritten naming. Planning only; no implementation authorized. See [adopted direction](18-recommended-sprint-direction.md) for scope precedence.

Status: proposed data contract and safeguards. Retention periods and final participant wording are undecided.

## Proposed records

| Record | Important fields | Purpose |
| --- | --- | --- |
| Session | ID, started/completed times, stage, revision, capture status, optional-question offered/answered state | Isolate one encounter and recover its state. |
| Participant slot | Session ID, A or B | Attribute turns without participant name registration or an identity/account requirement. |
| Turn | ID, session, slot, question, order, completion time | Separate each story and reflection. |
| Transcript segment | ID, turn, sequence, time range, finalized text, uncertainty | Preserve order and evidence; interim captions need not become permanent records. |
| Meal detail | Source segment, dish label, stated ingredients, person reference, uncertainty | Separate reported information from interpretation. |
| Reflection | Speaker, partner story reference, selected detail, evidence | Preserve what the listener actually noticed. |
| Composition | Input revision, components, placement, attribution, explanations | Connect the plate to its sources. |
| Image job | Session, revision, provider ID, state, attempts, asset | Keep slow work attached to the right encounter. |
| Asset | Storage key, type, source, revision, visibility | Track generated and authored media. |
| Contribution | Session, plate title, chronology key, publication state, approved excerpt | Place only approved material on the shared table. |
| Keepsake access | Opaque token reference, result ID, revoked state | Support a stable link without exposing sequential private records. |

These are conceptual records, not database migrations. Exact fields, constraints, and indexing belong to a later implementation decision.

## AI input and output rules

Separate story evidence, listener evidence, and system instructions. Prefer finalized segments. Mark unfamiliar or uncertain food names instead of silently substituting a more familiar dish.

The interpretation response should include the source of each component, a concise composition description, grounded explanation text, uncertainty, and any reason the result should not be revealed automatically. Both participants must remain represented.

Do not generate personal history for the ingredient-only example. Do not claim that pasta inherently represents love, assign a new cultural identity to the pairing, or convert a tentative listener interpretation into the storyteller's belief.

If the stories lack ingredient detail, ask a useful clarification or preserve the uncertainty. A verified general ingredient reference may help understand a food, but it cannot establish a particular family's recipe.

## Timing contract

Meal stories support an initial visual proposal. Listening responses support the final explanations. Every job records the inputs it actually used. Extra generation-delay prompts are outside the reduced sprint scope. Later responses do not automatically trigger another image. If a new detail invalidates the visual proposal, flag the mismatch; the correction path remains unresolved. Never claim an earlier image was generated from words spoken after its submission.

## Capture, retention, and sharing

Current capture boundary: introductions are unrecorded. Do not acquire, stream, transcribe, or buffer introduction audio. After the notice and Begin, capture starts with the meal-memory prompt displayed. Proposed retention default: stream audio for transcription during that deliberate exchange and do not retain raw audio unless a separate testing need and permission justify it. Streaming still transmits audio to a provider; the notice must explain that accurately.

Decide how long finalized transcripts, generated assets, and diagnostic logs remain stored. Minimize transcript exposure in logs. Retaining a final public plate does not require publishing the full conversation.

Keep three actions distinct: participating in microphone capture, keeping a private result, and contributing selected material to the shared table. The exact consent interaction and whether either person can withhold publication remain to be agreed; proposed rule is publication requires both people's agreement.

A QR keepsake link may be forwarded by anyone who has it. Describe that access model accurately. If stronger privacy is required, revisit the design rather than implying that an unlisted link authenticates its owner.

## Publication and withdrawal

Publish an approved title, plate, selected explanations, and any explicitly chosen story excerpt. Do not publish raw audio or full transcripts by default. Define a practical withdrawal route and record what deletion covers, including copied files and provider retention limits.

Before public operation, confirm organizer expectations, rights to reference art, provider terms, and the participant notice. This document makes no legal or compliance claims.

## Result navigation and keepsake planning

Persist each contribution so browsing earlier plates does not discard the pair's result. Keep the active session, selected archive contribution, and QR target explicit and separate. A small QR beside the plate is the preferred placement under discussion; an artwork-integrated code is exploratory. Either must encode a real stable contribution URL, not depend on an image generator inventing machine-readable modules.

## Latest short-flow data boundary

Do not record “What did you eat today?” or use it as an input to composition. The active recorded turns are meal memories and listening responses. The title is handwritten on a physical card. No digital card-image or stroke record is required. Optional operator title transcription remains undecided; do not invent an implemented schema. Archive selection might need its own selected-contribution reference if retained.

The proposed three-clip voice-selection step is deferred. Current planning does not authorize retaining raw audio, cutting clips, public playback, or collecting permissions through an assumed clip-selection interface. The earlier “Who would you want to eat this with?” closing reflection is also deferred.

## Approved origin-story record and motifs

Proposed contribution additions: approved source-A summary, approved source-B summary, combination explanation, optional approved listener detail, and selected public phrases. Attribution may use A/B without names. Retain evidence references privately; publish only the approved rendering. Existing publication permission must cover these story fields, not merely the food image.

Proposed motif record: session/contribution reference, source segment and speaker, object or phrase, quote-versus-paraphrase label, asset or placement reference, and public visibility. The bicycle example is hypothetical; it must never be stored as either creator's actual story. Public source summaries must not fabricate a reason for a composition or imply that a generated recipe was cooked.

## Personal versus history note content

Use separate fields or conceptual records for participant-origin text, listener reflection, and sourced food history. Proposed history fields: food identifier, concise account, source URL/title, scope (brand, product, preparation, or tradition), and verification date. Do not overwrite the participant's recipe or infer a family history from general sources.

The open note stores only selected contribution, ingredient, and view (personal/history/closed). Opening history does not consent to publication, start recording, or require a new generated image. No database schema has been created. Unavailable-history wording and retention of cached historical content remain open.

## Adopted output records

Separate the food image's meal-story input revision from the story layer's listening-response revision. Each story-layer phrase, explanation, attribution, or motif has source references; selected interpretations remain distinct from exact quotations. No new database has been created.

The physical card is the authoritative handwritten title artifact for the sprint. Digital title may remain absent until a chosen operator-transcription workflow supplies it. No handwriting stroke/image record or OCR is required. Capture ends after listening; no public audio clips are part of this scope. QR and broad history remain secondary to the completed encounter.

## Public documentation after kickoff

Organizers state they intend to display every team's work on moma.org and that creators retain their IP. Exact display materials/hosting and written license terms remain unreviewed. Treat the final public project package separately from participant keepsakes and archive permission. Do not use participant audio, stories, or handwriting publicly merely because organizers request a project display. The deferred public-audio feature remains deferred.
