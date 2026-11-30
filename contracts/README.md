# Our Table contracts

Version `1.0.0` is the proposed shared interface for the first local encounter. It includes JSON Schema, labeled fixtures, and checks. No provider, microphone, database, generated artwork, or publication service is connected.

```sh
# From the repository root; Python standard library only.
python3 contracts/checks/validate.py
```

## Shared records

| Record | Purpose | Access |
| --- | --- | --- |
| `private_encounter` | Session, four turns, finalized segments, frozen image job, separate story layer, approval and evidence mappings. | Private coordinator/operator. |
| `complete_turn` | Done or Pass with session/turn IDs, request ID, and expected session revision. | Private command. |
| `contribution_rendering` | Plate asset, food-detail labels, both origin summaries, combination explanation, and approved story traces. | Approved fields only; samples remain labeled. |
| `table_selection` | Own contribution, archive selection, one note, and keepsake target. | Client state; grants no access. |

[v1/schema.json](v1/schema.json) defines the records and reusable nested types. IDs carry no participant identity. A is the first meal storyteller; B is the second. Listening A responds to B; listening B responds to A. Nested segments belong to their enclosing session; transport adapters must include that session ID when sending a segment separately.

[v1/rules.md](v1/rules.md) defines capture, turn finalization, immutable inputs, stale-result rejection, approval, and note navigation. The essential boundary is one image from both meal memories, followed by an independently revisioned listening-driven story layer. Capture stays off during warm-up and stops after listening. Naming uses a physical card; `digital_title` may be absent. Archive selection preserves the saved own result and opens one note for both earlier stories.

## Sources and samples

Private evidence never enters archive/keepsake responses. Those responses use `contribution_rendering`, not a serialized private encounter. `quotation` requires an exact verbatim source and speaker attribution; `paraphrase` restates meaning; `interpretation` labels a composition or selected relationship. Motifs need evidence and an explicit visual association. Validation checks references and exact quotation; semantic grounding still needs review.

The fish/Maggi fixture uses synthetic indirect paraphrases of the [supplied planning summaries](../planning/04-experience.md#fish-and-vegetable-maggi-example). It preserves the father's continuing wish to cook and the mother's care through feeding her child well. Particular vegetables, warm-up answers, and a plate title were not supplied. The cooking-pan motif is an authored association with cooking, rather than a reported object.

The soup/bread fixture repeats the [explicitly fictional adopted study](../output/our-table-storyboard/adopted-two-layer-plate-prompt.md). All renderings are `sample_only`; simulated `fixture_only` approval grants no publication permission. Both slots must approve the exact rendering revision before a future real public release. Capture, keeping, naming, and publication are separate decisions. Placeholder asset IDs identify no generated image, URL, or access token.

## App adoption and validation

The foundation app can use `v1/fixtures/renderings/` for labeled sample views and map the selection fixtures to local state. Keep `v1/fixtures/private/` out of public/client bundles. The app owner chooses generated types or a small explicit mapping and validates external structured output server-side. This chat does not edit `web/` or select its schema library.

The dependency-free checker implements the JSON Schema keywords used here and adds cross-record positive/negative cases; it is not a general JSON Schema validator. A Draft 2020-12 validator can check shape independently. Neither check proves live capture, provider timing, or consent.

Reject unsupported `schema_version` values. Breaking changes require a new major version; optional fields require strict consumers to upgrade before sending them. Compare the contracts with the foundation/design handoffs before integration. [provider-readiness.md](provider-readiness.md) records the unresolved access, budget, transport, retention, and recovery work before a live request.
