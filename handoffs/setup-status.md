# Initial setup status

November 30, 2026.

## Completed

- Created private GitHub repository: https://github.com/Parthawe/our-table
- Connected origin and pushed main baseline commit b181303.
- Added root AGENTS.md, Git ignore rules, implementation launch plan, and handoff ownership.
- Preserved concept images and curated planning in Git. Excluded raw organizer-source snapshot, environment files, generated ZIPs, PDF reviews, and runtime output.
- Started three separate user-owned chats in the existing local project, with disjoint directory ownership and no worktrees.

## Delivery chats

| Title | Thread ID | Owns |
| --- | --- | --- |
| Our Table — App foundation | 01a22d3a-83e6-7772-8021-c47d66491bc9 | web/**; handoffs/foundation-status.md |
| Our Table — Voice and AI contracts | 01a22d3a-ce56-7c41-b0a9-7a7f97be0812 | contracts/**; handoffs/voice-ai-status.md |
| Our Table — Table experience | 01a22d3b-1a24-75d1-b48a-b116e7202b6e | design/**; handoffs/table-experience-status.md |

All three initial handoffs completed. Commit cbafea8 checkpoints the initial scaffold, contracts, and design handoff. One sample-only encounter is now integrated and reviewed. No paid providers, subscriptions, secrets, or public deployment are configured.

## Local sample delivered

- Preview: http://127.0.0.1:3100/table. Server and restart details are in handoffs/foundation-status.md.
- The stored fish/Maggi path includes two meal turns, two listening turns, one fixed authored food illustration, independent story traces, adjacent personal notes, physical-card naming confirmation, and one fictional earlier plate with both origin stories and return.
- Naming gates archive access. Notes replace one another; stale selections are rejected. Pass blocks an incomplete reveal; end/reset/reload behavior is explicit.
- The foundation chat passed lint, type checks, seven state/fixture tests, production build, browser/keyboard review, and a 390-pixel viewport check. The setup chat reviewed the code and handoff, reran all seven tests and the contract checker (seven fixtures, 47 cases), and verified HTTP 200 plus the blocked microphone/camera policy at the preview URL.
- Only public sample rendering snapshots enter the runtime. No live capture, provider calls, hosted saving, functional QR, public approval, or authenticated operator actions are claimed.
- Updated the partner Docs and planning index to distinguish completed sample work from the later live pipeline. Existing historical studies remain available.

## Plan

Initial scaffold, contracts, interface handoff, and the fixture-driven complete encounter are done. Next, use the sample to rehearse the pair's exchange, confirm venue hardware, and settle provider access/costs before live voice/AI/persistence work. Venue validation and a short deck-led presentation follow. Full adopted experience and constraints are in planning/24-implementation-launch-plan.md.

## Remaining user decisions

Latest user-reported progress: the Claude `Our Table Pilot` workspace has a $1.50 monthly limit and its API key is saved by Parth. Deepgram's dashboard is open, but its project/billing checks have not been confirmed. BFL setup is unconfirmed. Parth requested continuation in Anthropic Claude; `CLAUDE.md` and `handoffs/claude-continuation.md` now provide the local handoff. No Claude session was launched and no keys, account access, or Codex chat history were transferred.

Venue hardware, operator transcription of the physical plate name, actual provider account access/credit balances, Deepgram's opted-out tariff, and public data/retention permissions. Parth selected Deepgram Nova-3 Multilingual, Claude Sonnet 5.5, and BFL FLUX 3 Image with a $5 total pilot usage ceiling. He explicitly requested no provider connection or paid calls yet. Account/key and spending-control guidance is in planning/26-provider-choice-and-cost.md; neither the controls nor live adapters have been configured. The suggested $40 sprint ceiling is not approved.
