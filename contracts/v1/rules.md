# Our Table v1 behavior and evidence rules

These rules accompany [schema.json](schema.json). They specify cross-record behavior that JSON shape validation cannot establish. Version `1.0.0` remains a proposed integration boundary, with no live adapters.

## Turns and capture

The order is meal A, meal B, listening A, listening B. A turn moves from `pending` to `active` to `completed`. `done` and `pass` are deliberate commands. Silence, provider endpointing, or image completion never advances a turn.

The coordinator checks `expected_session_revision`, confirms the active turn, drains finalized transcript segments for Done, and atomically records completion at the next session revision. Pending finalization is an application operation; do not acknowledge completion while its final segments can still arrive. A replay with the same request ID and identical command returns the existing completion, even if the session revision has since advanced. Reuse for a different turn, action, or expected revision fails. Request IDs survive reloads.

Pass retains no story evidence for that turn. Empty or passed meal turns cannot start an image job; missing listening evidence cannot produce a ready story layer. Clarification, ending, and operator recovery remain to be agreed. Do not fabricate a missing contribution to complete the flow.

Finalized segments have a per-turn sequence starting at 1. Interim captions are outside this contract. Once a segment enters a frozen input, keep it immutable; transcript corrections after that point need an explicit correction/review path. `uncertainty` preserves unresolved words or ingredients. The removed transcript-review screen is not reintroduced.

The warm-up has `stage: icebreaker`, no active turn, no segments, and `capture_state: stopped`. No acquisition, buffering, streaming, or transcription occurs there. Begin displays the meal prompt and starts permitted capture; only a device acknowledgment allows `active`. Capture permission covers capture alone. Neither a completed image nor a sample fixture proves that a microphone is running.

After the final listening command, request stop and await acknowledgment while still in `listening` with no active turn. Only then enter `waiting_for_plate` or `reveal` with capture stopped. Exploration, naming, archive, completion, and early ending require stopped capture. A disconnect exposes `interrupted` or `failed`; it must not silently appear as Recording. Capture state reports hardware/adapter state, rather than the desired state of a button.

## Frozen image and independent story layer

After both meal turns finish with usable evidence, freeze `image_job.meal_input` with its own revision and exact turn/segment IDs. Components reference meal evidence and preserve contributions from A and B. Listening segments cannot enter this input. `composition.basis` is interpretation; it does not establish a cooked recipe, quantities, or cultural origin.

Use the stable request key `{session_id}:food-image:meal-{revision}`. Persist one logical image job before dispatch. A reload reattaches to that job. Operator retry may increase `attempt` on the same frozen input after checking the provider's actual result; the bounded retry policy is still open. No automatic additional images, alternate compositions, or replacement of a successful image are included. A provider idempotency guarantee is not assumed.

`story_layer.input.revision` is independent of the meal revision. Freeze both listening turns plus the meal evidence when building the layer. Each phrase, explanation, and motif names its source slot, partner/listener slot, component, and evidence. A later story interpretation can receive a new story-layer revision while retaining the exact image job and asset. It invalidates any earlier rendering approval. It does not claim that the earlier image used later words.

Accept an image result only for its original session, logical job ID, and meal-input revision. Accept a story result only for its original session and currently requested story-input revision, including the meal-input revision it references. Route late results to their original record; never attach them to whichever pair is now on screen. `check_update` demonstrates rejection of stale story revisions and replacement image jobs across snapshots; a live adapter still needs dispatch-time checks.

If later evidence contradicts the image, use `needs_review` and a concrete `review_reasons` entry. Hold the reveal and publication. Correction/retry policy remains unresolved. A late image permits a truthful partial story/status view in `waiting_for_plate`; an unsuccessful job is not a finished plate. `reveal`, naming, and archive require a successful image and ready story layer. No sample artwork can stand in as if it were generated from the pair's speech.

## Evidence, attribution, and approval

`quotation` means an exact contiguous fragment of a `verbatim_transcript` segment. Preserve its speaker. A synthetic paraphrase cannot supply a participant quotation. A quoted story trace also carries `quoted_slot` so the renderer can identify whether the quoted words came from the storyteller or listener. `paraphrase` restates source meaning; `interpretation` marks a selected relationship, composition, or visual association. These labels must remain available to the renderer so it can avoid invented quotation marks or first-person claims. Machine validation checks references and exact quotations; a person must still check semantic grounding and appropriateness.

The fish/Maggi sample assigns A to the supplied father's fish story and B to the supplied mother's vegetable Maggi story. Its text is synthetic indirect paraphrase from the planning summaries, not a raw transcript. No warm-up answer or plate name was supplied. Vegetables remain unspecified. The cooking-pan motif is labeled an authored visual association with continued cooking, rather than a reported object. No bicycle, future-child claim, extra ingredient, or invented regional identity is included.

Private `rendering_evidence` maps each rendered origin summary, optional listener detail, combination explanation, and story trace to evidence. These references never enter `contribution_rendering`. The map uses stable paths such as `origins.A.summary` and `story_traces.father-phrase`; slot labels identify origins regardless of array order. General food history has separate sourcing and is outside these records.

Public `food_details` contains only component IDs, labels, and source slots. It lets the app select a food detail and find the matching origin summary without loading private composition evidence. Story traces refer to those component IDs. Labels/attribution must match the private composition in the approved snapshot; no hit regions are claimed.

Approval applies to an immutable rendering snapshot identified by contribution ID and rendering revision. The proposed gate requires both A and B to approve that exact set of fields; its participant interaction and wording remain open. A changed public field needs a new rendering revision and new approval. Capture permission, private keepsake access, physical naming, and public contribution remain separate actions. A digital title is omitted until an operator-transcription workflow is explicitly chosen; there is no handwriting image, stroke data, or OCR field.

All supplied renderings are `sample_only`. Their simulated `fixture_only` approval is for local checks and grants no actual publication permission. The soup/bread record repeats the fictional grandfather's Sunday soup and sister's bread after school from the adopted study. It has no invented real visitor identities, private transcripts, or listener responses. Render its fictional label whenever displayed. `approved` is reserved for a future genuinely approved rendering; `withdrawn` must be removed from public responses and navigation.

## One note and archive selection

`active_contribution_id` preserves the pair's result. `selected_archive_id` changes only the browsed plate. Earlier-plate access starts after physical naming and stopped capture. `note` is either null or one object, so both approved origin stories share one adjacent note.

An ingredient opens `personal`; optional `history` replaces that note. Selecting another ingredient resets to personal. An archive selection opens `archive_overview`; its origin action replaces it with `archive_origins`. Close sets only `note` to null. Back to our plate clears archive selection and restores the active result. None of these actions starts capture or generation.

Increment `request_revision` for every note/selection change, including Close. An asynchronous response must match that revision, contribution ID, component ID where present, and note view before rendering. These are response-acceptance rules, not permission to expose private evidence. A stale response cannot reopen a closed note.

The initial contract permits only own-plate keepsake targeting; archive views have a null `keepsake_target_id`. The own view may also leave it null while QR access is unavailable. These IDs are not URLs, access tokens, or grants. This conservative default can change after the keepsake workflow is chosen. A history note state does not implement food-history retrieval or promise available content.
