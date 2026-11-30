# Our Table · planning

Updated November 30, 2026. Creators: Parth and Alfonssette.

This folder holds the MoMA × Anthropic Creative Sprint plans. Initial setup and a local sample encounter are now authorized. Implementation lives in `../web/`; contracts, design specifications, and delivery evidence live in their own directories. No provider, hosted database, deployment, or paid subscription is configured.

For the current decisions after kickoff, read [the kickoff decision brief](23-kickoff-decisions-and-next-steps.md) first.

Start with [the consolidated project brief](OUR-TABLE-MASTER-BRIEF.md) for one complete read-through, including the latest motifs, archive origin stories, calendar, and references.

## Adopted sprint scope

One complete two-person encounter, followed by optional discovery of at least one earlier encounter. Keep side-by-side seating, an unrecorded warm-up, recorded meal memories and listening responses, one shared food image, a separate listening-driven story layer, one contextual note at a time, and naming on a physical card with a pen. Save completed contributions separately; use genuine consented prior contributions or explicitly labeled examples.

Food-image generation starts after both meal stories. Listening changes independently rendered phrases, explanations, source attribution, and a few grounded drawn motifs without automatically generating another food image. Stop recording after both listening responses. Use explicit turn completion for the first demonstration.

QR result access is secondary to the complete encounter. Broad food-history retrieval, restaurants/maps, public audio clips, generated 3D, multiple image variants, decorative QR engineering, and digital handwriting are deferred. A verified history note can demonstrate the optional layer without becoming a requirement for every dish.

Hardware, source permissions, generation-delay/retry details, and whether an operator transcribes the physical plate title into the digital keepsake remain open. No automatic handwriting capture or digital title transfer is promised. A six-minute core encounter is a provisional pacing target, not measured performance.

## Read in this order

| File | Purpose |
| --- | --- |
| [01-proposal.md](01-proposal.md) | Project summary, audience, scope, and relationship to Create Connections |
| [02-thesis.md](02-thesis.md) | Artistic intent, participant takeaway, and role of AI |
| [03-hypotheses-and-evaluation.md](03-hypotheses-and-evaluation.md) | What we believe, what could disprove it, and how to investigate |
| [04-experience.md](04-experience.md) | Questions, participant journey, timing, touch, and recovery |
| [05-art-direction.md](05-art-direction.md) | Illustration, references, shared plate, and growing tablecloth |
| [06-architecture.md](06-architecture.md) | System boundaries, asynchronous work, and candidate stack |
| [07-engineering-plan.md](07-engineering-plan.md) | Proposed work packages, acceptance criteria, and technical investigations |
| [08-data-and-ai.md](08-data-and-ai.md) | Session records, AI grounding, sharing, and data lifecycle |
| [09-installation-and-operations.md](09-installation-and-operations.md) | Hardware, physical layout, operator needs, and venue questions |
| [10-sprint-and-continuity.md](10-sprint-and-continuity.md) | Working schedule, demo scope, costs, and life after the sprint |
| [11-decisions-and-questions.md](11-decisions-and-questions.md) | Decision register, rejected directions, risks, and unresolved questions |
| [12-evidence-and-references.md](12-evidence-and-references.md) | Source material, existing images, and technical documentation |

## Status language

- **Current direction** means the pair has expressed a preference in the discussion. It can still change.
- **Proposed** means a planning recommendation that has not been adopted or tested.
- **Unconfirmed** means organizer information, equipment, performance, cost, or behavior still needs evidence.
- **Deferred** means an idea is retained but is outside the proposed first demonstration.

Use the decision register when a direction changes, then update the relevant specification. Keep this index brief. Each subject has one main document so contradictory copies do not accumulate.

## Decisions still needed

1. Confirm venue equipment and the final presentation slot.
2. Choose provider access, models, and a cost boundary before live pipeline work.
3. Agree on story retention, sharing permissions, and private keepsake access before saving real contributions.
4. Decide whether an operator transcribes the physical card title. No automatic digitization is promised.
5. Measure capture and image timing before settling delay and retry behavior.

Explicit turn completion, two independent plate layers, physical naming, and capture stopping after listening are adopted. Extra mandatory questions are outside the reduced flow.

## Visual references

[Storyboard 15](../output/our-table-storyboard/15-adopted-two-layer-plate-storyboard.png) shows the adopted flow. [UI study 13](../output/our-table-storyboard/13-plate-personal-story-and-food-history.png) and [UI study 14](../output/our-table-storyboard/14-earlier-dish-two-origin-stories-ui.png) explain the adjacent personal note and earlier-origin interaction. Older storyboards are historical references. A drawn QR in a concept is not a working result link.

## Current working documents

- [Adopted sprint direction](18-recommended-sprint-direction.md): reduced scope and rationale.
- [Kickoff decisions](23-kickoff-decisions-and-next-steps.md): organizer guidance and corrections after November 30.
- [Implementation launch plan](24-implementation-launch-plan.md): authorized tasks and chat ownership.
- [Local sample acceptance](25-local-sample-acceptance.md): what the fixture encounter must demonstrate.
- [Provider choice and pilot budget](26-provider-choice-and-cost.md): selected providers, approved $5 pilot usage ceiling, account/key instructions, verified public rates, and remaining billing checks. No services connected.
- [Setup status](../handoffs/setup-status.md): completed work and verification evidence.
- [Midweek update draft](20-midweek-update-draft.md): revise before the December 2 deadline; not submitted.

The [concise shared Google Doc](https://docs.google.com/document/d/1oumKSAPfe8wCAhcwV93rhjckIYLBVATGjx8ppFcngDs/edit) gives the partner-facing decisions. The longer dossier retains the concept history and references.

The November 30 launch authorization supersedes earlier planning-only limits for initial setup and local fixture integration. Deployment, purchases, paid API calls, external sends, and submissions remain outside scope.
