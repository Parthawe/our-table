# Our Table interface handoff

November 30, 2026. Written specification for the initial sample-data build; no interface has been rendered or tested. Read with [asset plan](asset-plan.md). Product authority: [launch plan](../planning/24-implementation-launch-plan.md), [adopted direction](../planning/18-recommended-sprint-direction.md), and [participant experience](../planning/04-experience.md). These supersede historical restrictions and older concept states.

“Adopted” below records Parth's decisions. “Recommended” supplies implementation defaults for review through the local prototype. Open decisions remain open.

## Encounter and exact copy

Adopted: two people sit side by side at the same edge of a horizontal screen-table. All prompts face that edge. Two empty settings precede one shared food image. No camera, identity form, individual meal previews, or recording during warm-up. Use internal A/B slots; participant names are unnecessary.

The following is the proposed copy set, retaining the adopted questions. A and B identify turns, not registered identities. Assign A to the left seat and B to the right as a recommended starting convention; show the active seat in words as well as position.

| Stage | Display copy | Action and transition |
| --- | --- | --- |
| Warm-up | “What did you eat today?” / “Each answer briefly.” / “Microphone off” | “Continue” opens the capture notice. No capture, streaming, transcription, or buffering. |
| Capture notice | “Next, take turns sharing a meal memory, then tell each other what stayed with you.” / “Recording starts when you begin and stops after both listening responses.” / “You can pass or stop.” | “Begin” displays the meal prompt and requests permitted capture. Final saving, retention, and permission information must be supplied before live use. This copy alone is insufficient consent information. |
| Meal A, then B | “What's a meal that reminds you of someone?” / “Who were you with? What do you still remember?” / “A smell, a texture, something somebody said.” / active label “Left seat's turn” or “Right seat's turn” | “Done” finalizes that turn once. “Pass” records a skipped turn without invented content. After both completed meal memories, freeze their revision and start one food-image request. |
| Listening A, then B | “What's one detail from their story that stayed with you? And why that one?” / “Tell your partner.” / active seat label | A responds to B's story; B responds to A's. “Done” finalizes each response. Image work continues independently. No second food request. |
| Stopping capture | “Stopping recording…” | After the last listening turn, stop capture and streaming. Keep the reveal gated until capture is confirmed stopped. A capture fault requires operator attention. |
| Waiting, if needed | “The food illustration is still being made.” / “You can explore your story details while you wait.” / “Microphone off” | Show available grounded story details in the reserved note area. Reveal only after both listening turns and at a conversational boundary. No time estimate or simulated percentage. |
| Reveal and inspection | “Your shared plate” / “Choose a food detail to explore.” / “Microphone off” | One food image plus the independent story layer. Personal notes open on selection. “Name our plate” moves to physical naming. |
| Physical naming | “What would you name it?” / “Write it together on the paper card.” / “The handwritten name stays on your card.” | Recommended confirmation: “We've named our plate.” Confirms physical completion only. No keyboard title field, digital ink, camera, OCR, or automatic title transfer. |
| Completion | “Your plate is on the table now.” / “It began with both your stories.” | “Explore an earlier plate” is optional and unlocks only after physical naming confirmation. “Finish” leaves the saved own result available until an explicit operator reset. |
| Earlier browsing | “Explore earlier plates.” / “Choose a plate to discover its stories.” | Select an earlier contribution, then its overview and two-source note. “Back to our plate” always restores the pair's own result. |

For the initial fixture build, show “Sample mode. Recording and generation are simulated.” throughout. Use “Show sample turn” for fixture progression and “Sample turn” in place of live recording status. Label the displayed result “Sample shared plate.” Never show an active Recording state when the microphone is unused. The live flow above specifies future behavior, not current capability.

## State and recovery rules

Adopted: explicit turn completion; capture only during memories and listening; capture stops after listening. Keep capture status separate from conversation stage, image job status, story-layer status, saving, and public availability. A completed job never advances a speaking turn.

Recommended capture labels: “Microphone off”, “Starting microphone…”, “Recording”, “Recording interrupted”, “Microphone unavailable”, and “Stopping recording…”. Render the actual state with text and a distinct symbol. Recording may use a colored dot but must remain identifiable without color. Show the active turn's provisional captions in readable type; distinguish pending captions from finalized material. Do not restore the removed transcript review screen.

Keep “Stop recording” reachable during starting and active capture. It stops capture immediately and pauses progression. Recommended next actions are “Resume recording” and operator-assisted “End encounter”; resuming needs a deliberate action and the same turn identity. Do not finalize an interrupted turn silently. A recommended end confirmation says “End this encounter?” with “Keep going” and “End encounter”. Ending confirms capture stopped and reports the actual save state; it does not promise deletion or a finished result.

Recommended incomplete-input behavior: Pass is always available, but two absent meal memories cannot produce a claimed two-source plate. Hold image submission when either meal lacks usable evidence: “We need a meal detail from each of you to make a shared plate.” Offer operator help or end. If a listening response is skipped, retain its absence: “No listening response shared.” Never invent a noticed detail or imply that both responses shaped the layer. Accessible non-speech input needs an agreed route before live participation; an operator-assisted text route may preserve the same turns and evidence without collecting names.

If only the story layer is late, show “The story details are still being prepared.” in the note area; keep the food asset stable. If it fails, show “The story details couldn't be prepared.” Do not mark a food-only output complete. If the image fails, show “The food illustration couldn't be made. Your story details are still available.” only when those details exist. Operator actions “Retry image” and “End encounter” are recommendations; retry limits, wait thresholds, and the later-evidence correction policy still require a decision. Retry must remain attached to the same session and frozen meal revision. No automatic variants or sample replacement.

Saving uses truthful states: “Saving your plate…”, then “Your plate is saved.” only after persistence succeeds; otherwise “Your plate hasn't been saved yet.” with “Try saving again”. Keep the result onscreen on save failure. Do not reset or open archive browsing on a false save success. The fixture build must label any browser-only storage and its limits. A mismatch between later evidence and the food is flagged for the operator; do not quietly regenerate or claim it is resolved.

## Layout and independent story layer

Adopted: the food is primary; short traces and drawings surround it; deeper detail appears in one nearby note. Studies [13](../output/our-table-storyboard/13-plate-personal-story-and-food-history.png) and [14](../output/our-table-storyboard/14-earlier-dish-two-origin-stories-ui.png) reserve the right side for that note. Keep this area reserved even when closed, so opening text never shifts or shrinks the food.

```text
                         far edge
  Our Table              short attributed traces
  [one food image]       [one reserved note area]
  [grounded motifs]      [Close / note navigation]
  detail selectors       stage action / capture status
                shared seating edge
                  person A   person B
```

This is a spatial relationship, not a hardware drawing. The food, source anchors, note, capture status, and navigation retain their positions across personal/history and overview/two-story switches. Reflow at layout breakpoints as a whole; never animate the food to make space for a note. For a narrow or pointer-only demonstration, place the note below the food without overlay and label the actual input method. Confirm this adaptation on the equipment before claiming a table experience.

Use these separate rendering groups:

1. One food asset from the finalized meal memories. No baked-in story text, title, source names, or QR. Distinct portions are valid. Preserve the image asset and its placement when listening details arrive.
2. A story layer from finalized listening evidence: a few short paraphrases or verified quotations, explicit source labels, short explanations, and grounded authored motifs. Anchor these around the food rather than repainting it. Keep visual space for both sources even when one has less text.
3. The one-note reading area and stable control region. Connect a selected food detail to its note with a quiet outline/connector; never rely on the connector alone to identify it.

Recommended density budget: at first reveal, show at most one short trace per source and a few grounded motifs. Selection reveals explanation and attribution in the note. Additional detail should appear by choice, not timed decoration. Omit a motif when evidence is absent. Preserve both “whose meal” and “who noticed it”; they are different roles. If sources share a food detail, show both attributions rather than arbitrarily choosing one.

For the supplied fish/Maggi example, vegetable Maggi belongs to Parth's meal memory and fish with coconut–tomato sauce to Alfonssette's. Parth notices the father's continuing wish to cook; Alfonssette notices the mother's lasting care. Use those as labeled paraphrases. Do not copy the concepts' particular vegetables, invented quotes, regional identity, or hypothetical bicycle into source evidence.

Typography: actual Caveat for short prompts, headings, and short traces; readable upright text for captions, status, source labels, buttons, and note bodies. Supporting type remains to be chosen through comparison with real Caveat. Keep the warm cloth, dark ink, and food colors as the concept direction; final palette, texture, type scale, and line weight are unselected. Avoid texture behind small copy and food-shaped control decoration.

## One-note behavior

Recommended implementation names below describe behavior, not a replacement for the contracts chat's schemas. Note state is separate from the current pair's contribution and the browsed contribution.

| Action | Note result | Preserved state |
| --- | --- | --- |
| Select food detail | `personal(detail)`; heading is the food label; sections “From the left seat's story” / “What the right seat noticed”, with roles reversed as needed | Food asset, position, own contribution, capture off |
| “About this food” | `history(same detail)` replaces personal text; show a short account, scope qualifier, and named source links | Selection and food position |
| “Back to the story” | `personal(same detail)` | Same source identity |
| “Close” | `closed`; clear food-detail selection | Result and saved record |
| Select a different food detail | `personal(new detail)` even if history was open | No stacked note; old request invalidated |

Exact sample personal copy for Vegetable Maggi: “From Parth's story” / “His mother added vegetables to Maggi so he would eat well.” / “What Alfonssette noticed” / “She noticed how that care has stayed with him.” These are paraphrases, with no quotation marks. Use supplied names only in this explicitly labeled reference example; names are not required from visitors. For general sessions use seat labels in the own view and anonymous Story A/B labels in an approved public view.

History remains optional and outside the core pipeline. If no verified note exists, show “Food history isn't available for this detail.” as quiet supporting text; keep the personal note usable. Do not render a dead About action. If a supported note is loading, retain its heading and show “Loading food history…”; failure says “Food history couldn't be loaded.” with “Try again” and “Back to the story”. No broad retrieval or historical claim is required by this handoff. Any future history note needs its own evidence and a qualifier distinguishing food/brand history from a family memory.

Every story item needs a contribution, source turn, speaker role, listener role when applicable, evidence reference, and quote/paraphrase distinction. Render only reviewed/approved display fields for their intended audience. Do not send private transcripts to archive readers. Reject late note or layer responses whose contribution, detail, or revision no longer matches the current selection. Never pair an old story with a new dish.

## Earlier encounter and physical return

Adopted: earlier plates appear after naming. Both approved source stories share one adjacent note. The own result remains recoverable. Recommended default: the pair chooses one plate together; browsing begins only on “Explore an earlier plate”, with no automatic arrival or wraparound. Chronological ordering remains visible in the sequence. Provide “Previous plate” and “Next plate” buttons alongside an optional horizontal swipe. Disable the unavailable direction at each end.

| Action | Result |
| --- | --- |
| Enter archive | Continuous tablecloth view; no note open; persistent own-result thumbnail and “Back to our plate” |
| Select an earlier plate | Open `overview(earlier contribution)` in the reserved note; maintain the selected plate's identity and show its real title only if available |
| “Meet the two stories” | Replace overview with heading “How this plate began”, “Story A · [food/detail]”, “Story B · [food/detail]”, both approved summaries, and one grounded composition explanation. Include approved listening details where useful. |
| “Plate overview” | Restore the same earlier contribution's overview |
| “Close” | Close note; retain that earlier plate selection |
| Previous/next/swipe | Close old note, select the next contribution, and invalidate old content requests; deliberate selection reopens overview |
| “Back to our plate” | Restore saved own image and story layer, note closed, with naming-complete state preserved |

The soup/bread fixture uses “Fictional example” beside the selected plate and in its note. Overview: “Soup and bread, brought together from two memories.” Two-story copy: “Story A · Soup” / “A grandfather's Sunday soup.” / “Story B · Bread” / “A sister's bread after school.” / “Their memories became soup served with bread.” These are fictional summaries from the study, not visitor testimony. Show “No earlier plates are available yet.” when there are no approved entries, with “Back to our plate”. A failed load says “This plate's stories couldn't be loaded.”; retain a clearly identified image, retry, and return controls. Never fill missing public stories from private data.

Recommended keepsake behavior: QR only on the own result, labeled “Keep our plate”, and only when a working stable link exists for that contribution. Omit it from earlier views; restore the same destination on return. Do not display a raster placeholder as scannable. QR access, saving, and public contribution remain separate. Neither “We've named our plate” nor “Finish” publishes anything.

Provide a paper card and pen on a dry, reachable surface outside the active screen. Keep the complete digital plate visible while writing. The card has no mandatory personal-name fields. Digital title transcription is undecided: retain a neutral “Your shared plate” label until Parth chooses a workflow. Do not claim that the digital keepsake contains the physical title or a card scan.

## Access and input requirements

All controls need visible labels, focus feedback, and keyboard operation. Tab follows stage, selectable food details, note actions, then navigation; Enter/Space activates buttons. Escape closes a note and returns focus to its opener; it must never end a turn or discard a session. Opening a note moves keyboard focus to its heading; closing returns it to the food-detail or earlier-plate selector that opened it. History/story switches keep focus within that same note; archive selection changes announce the selected plate. Announce capture transitions and loading errors without repeatedly reading every provisional caption. Notes are adjacent regions, not modal focus traps.

Provide labeled food-detail buttons equivalent to image tapping. A generated bitmap has no verified hit regions; use these selectors until mappings are inspected. Selection needs text plus an outline, not color alone. Motifs must not intercept input or become unexplained focus stops. Meaning carried only in a drawing needs a text equivalent. Keep note content readable without hover; support text enlargement, wrapping, reduced motion, and scrolling without hiding Close or return navigation.

Recommended touch arbitration: serialize accepted activations; one gesture owns navigation until release, with concurrent contacts ignored. A later deliberate tap can replace selection. Cancel a swipe begun on an actionable control; do not advance a plate on a small tap movement. Choose drag thresholds on the actual device. Guard Done against duplicate activations and stage changes during held contact. Never require multi-touch, dragging, or a swipe to reach an action.

Keep primary controls near the shared seating edge and reachable from both seats. Final target dimensions, reading sizes, brightness, viewing angles, and physical reach require the actual display, screen scaling, mounting height, and touch support. Test both seated positions; no pixel geometry in a concept proves reach or legibility. Privacy/retention information and any policy links require approved content and working destinations before live recording or public release; do not invent those promises.

## Integration acceptance checks

- Warm-up never captures audio. Capture starts only after Begin, labels follow actual state, and capture is confirmed off before reveal/naming/browsing.
- Both completed meal memories submit one image job; image completion cannot skip listening. Changing a listening fixture changes attributable story content while the food asset and placement stay identical.
- Personal → history → story → Close uses one note. A new detail opens personal first; stale results cannot overwrite it. Missing history leaves personal exploration intact.
- Naming is physical and explicitly confirmed. No earlier plate is exposed before that confirmation. Returning from archive preserves the exact own contribution and completion state.
- Overview → two stories → overview → Close has distinct effects. Both sources are visible in the same note; all example labels persist.
- Keyboard and pointer reach every action; image hit regions are unnecessary for basic access. Capture interruption, missing evidence, image/story failure, save failure, empty archive, and return have truthful states.

These are checks for the integrating chat to run. This handoff has been reviewed against the supplied text and actual concept pixels; application behavior, hardware usability, and performance remain unverified.
