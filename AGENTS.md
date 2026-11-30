# Our Table project instructions

## Current authorization

On November 30, 2026, Parth authorized initial project setup, a private GitHub repository, and separate implementation chats. Earlier planning-only restrictions still describe historical work, but do not prohibit the initial tasks below. This authorization does not include deployment, purchases, provider activation, paid API calls, external messages, submitting to organizers, or changing sharing permissions.

## Read first

1. planning/24-implementation-launch-plan.md
2. planning/18-recommended-sprint-direction.md (adopted despite its historical filename)
3. planning/04-experience.md
4. planning/23-kickoff-decisions-and-next-steps.md
5. planning/06-architecture.md and planning/11-decisions-and-questions.md

Use these to resolve conflicts in older concept studies. Storyboard 15 is the adopted-flow illustration; UI studies 13 and 14 explain the one-note interactions. Generated font appearance is not verified Caveat typesetting.

## Adopted product boundary

Two people sit side by side. Unrecorded warm-up; deliberate capture of meal memories and listening; recording stops after listening. One food image is requested after both meal memories. A separate story layer uses listening responses to select phrases, explanations, attribution, and grounded drawn motifs. Naming is on a physical card with a pen. Earlier-plate exploration follows naming; show both approved source stories in one note beside the dish. QR is secondary. No restaurant search, public audio, 3D, digital handwriting, automatic dish variants, or broad history retrieval in the first implementation slice.

## Shared local checkout and ownership

User-owned chats use this same local checkout. Do not change branches, reset, clean, stash, broadly stage, commit, push, or create worktrees from a delivery chat unless Parth later asks. Coordinate through files in your owned directory. Do not edit another chat's files or replace its incomplete work.

- App foundation chat owns web/**, including web/package.json and its lockfile. It may scaffold and verify a local app with explicit sample data only, then integrate the completed contracts and design into one local sample encounter under the continuation in planning/24-implementation-launch-plan.md. No live provider, microphone, hosted storage, or publication work is included.
- Voice and AI contracts chat owns contracts/** and handoffs/voice-ai-status.md. Initial task is contracts, schemas, synthetic examples, and a provider-readiness plan, with no provider connection or new paid requests.
- Table experience chat owns design/** and handoffs/table-experience-status.md. Initial task is the interface specification and design handoff, not application code or generated-media runs.
- The originating setup chat owns root setup files, planning launch notes, and handoffs/setup-status.md. Repository setup/push occurs before delivery chats are started.

Foundation status belongs in handoffs/foundation-status.md. These status files should state what was done, validation, limitations, and the next dependency. They are not permission to send another chat a message. Follow-up chat messages require user authorization.

## Working standards

Apply Parth's global writing and design instructions, including no-ai-slop, parth-design-taste, and anti-vibecoded-design; use relevant local skills when needed. Use real Caveat font assets only after checking their source/license. Keep readability, capture state, keyboard access, and touch reach clear.

No permanent provider key in browser code. No copied organizer tokens, personal activation links, attendee lists, raw recordings, or raw transcripts in Git. Preserve explicit sample labeling; fictional earlier-pair stories are not real visitor records. Public project-display intent does not authorize publishing visitor stories.

Initial app commands and setup live in web/. Use a committed lockfile and scoped quality checks. Do not introduce a root monorepo toolchain or a second package manager without a concrete need. Verify current package/framework guidance from official sources. Do not create deploy workflows or enable services as part of scaffolding.
