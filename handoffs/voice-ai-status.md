# Voice and AI contracts status

November 30, 2026. Initial contract handoff complete. Write scope: `contracts/**` and this file. No application, design, root, or planning files were edited.

## Delivered

- [Contracts README](../contracts/README.md): minimum shared interface, source rules, fixture usage, and app adoption path.
- [v1 JSON Schema](../contracts/v1/schema.json), version `1.0.0`: session/turns, explicit completion commands, finalized segments, one frozen meal-based image job, independently revisioned story layer, approval/evidence mappings, contribution rendering, and table/note selection.
- [Behavior rules](../contracts/v1/rules.md): capture boundaries, completion replay/revision handling, immutable inputs, stale results, quote attribution, review gates, physical naming, and one-note/archive navigation.
- [Fixtures](../contracts/v1/fixtures/): private synthetic fish/Maggi encounter; exact-retry Done command; separate sample rendering; explicitly fictional soup/bread rendering; own personal-note, archive two-story, and closed-archive-note states. All image assets are placeholders. No raw recording or actual transcript is included.
- [Provider-readiness notes](../contracts/provider-readiness.md): remaining authorization/access, budget, transport, timing, retention, and recovery dependencies. No current provider capability, plan, price, or latency claim is made.
- [Dependency-free checker](../contracts/checks/validate.py) and [cases](../contracts/checks/cases.py): fixture shape plus cross-record positive/negative checks. No package manager or runtime dependency was added.

Private evidence stays separate from rendering fields. Food-detail labels and A/B attribution are available in the rendering without exposing source segments. The fish/Maggi example preserves unspecified vegetables, the father's continuing culinary ambition, and the mother's lasting care. Its prose uses labeled paraphrases/interpretations. No participant identity, title, public audio, digital handwriting, automatic extra image, or fabricated personal motif is required. The pan motif is explicitly an authored association with cooking.

## Validation

`python3 contracts/checks/validate.py` passes all seven fixture files and 47 positive/negative cases. Checks cover warm-up/late capture, turn ordering and duplicate Done, cross-session output, frozen meal inputs, independent story revisions, evidence and quote speaker attribution, approval revision/scope, private-field leakage, fictional labeling, physical naming, archive selection, and note/keepsake targets. Valid waiting and review states remain partial results.

Independently checked the schema and all seven fixtures with the already installed `jsonschema.Draft202012Validator`; no installation was needed. Checked Python syntax, local document links, and scoped whitespace. These are data/contract checks, not provider, browser, microphone, persistence, hardware, or participant tests. Semantic grounding and participant approval still require review.

## Integration dependencies and limits

Read the completed foundation and table-experience handoffs. Their core flow aligns with these contracts. No cross-chat message was sent.

The foundation's current `web/src/fixtures/demo.ts` is a separate fictional preview, not this shared schema. The next integrating chat should map the public rendering fixtures and selection states into `web/`, keep private fixtures out of the client/public bundle, and walk a labeled sample encounter through physical naming and one fictional origin discovery. Source IDs alone do not implement a URL, asset resolver, QR, persistence, or permission.

The design spec has finer presentation states than the session enum: capture notice can remain an unrecorded local substate before Begin; stopping stays within `listening` until stop acknowledgment. Save/loading/error indicators need an explicit persistence mapping. Setting a contribution ID is not evidence of a durable save; archive access must wait for a real save acknowledgment in a future persistent implementation. None of that behavior is implemented here. Note response acceptance must compare request revision as well as contribution/detail/view; fixtures are not asynchronous transport.

The provisional contract blocks a ready story layer when listening evidence is absent; it supports review/end rather than inventing a partner response. Agree the accessible non-speech route, missing-input recovery, later-evidence correction, bounded operator retry, retention/withdrawal, both-person approval interaction, provider choice/budget, and digital title transcription before a live flow. API credits were not offered per kickoff; subscription details remain unverified.

No services were connected, activated, or configured. No credentials, paid requests, account creation, remote infrastructure, publishing, deployment, submission, external messages, Git mutations, or worktrees were used. Root setup ownership remains with the originating chat.
