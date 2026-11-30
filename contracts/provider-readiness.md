# Provider readiness

This phase creates contracts and local fixtures only. No speech, interpretation, image, storage, or hosting provider is selected or connected. No credentials, subscription activation, account creation, paid requests, or remote configuration were used.

The November 30 kickoff summary says API credits are not offered. The promised subscription's exact tier, term, and any API benefit remain unverified. A subscription must not be treated as payment for API requests. No current plan, model, latency, price, or capability claim is made here.

## Before a live adapter

| Dependency | Evidence needed before implementation |
| --- | --- |
| Authorization and budget | Explicit approval for the provider/request scope and spending limit; actual account access and offer terms. |
| Device and notice | Confirmed microphone/display, capture notice, intended provider transmission, and permission flow. No warm-up capture. |
| Speech transport | Official documentation for the chosen API/model's audio formats, finalization, endpointing, reconnect behavior, and credential lifetime. Test food names, accents, venue noise, interruption, and late final segments. |
| Interpretation | Official documentation for the chosen model's supported structured output. Check schema validation, missing evidence, uncertainty, attribution, source/instruction separation, and refusal/failure behavior. |
| Image jobs | Official documentation for request submission, status, result delivery, duplicate prevention, cancellation, retention, and billing. Preserve one job and meal revision; investigate an ambiguous timeout before retrying. |
| Assets and persistence | Private evidence access, approved-only projections, durable session/job ownership, URL/access policy, and withdrawal/deletion behavior. No public storage default. |
| Participant controls | Separate capture, keeping, and both-person publication decisions; agree retention, withdrawal wording, and operator recovery. |

Recheck official primary documentation at the time a provider/model is chosen. The planning candidates are options, not verified integrations. Adapters must keep permanent secrets server-side and redact private transcript content from routine logs. Provider identifiers stay in private job records.

## First measured trial after authorization

Use one consented test pair and the four explicit turns. Measure transcription finalization, image submission/completion, story-layer completion, and time after final listening. Verify that capture actually stops, a late result stays with its session, reloading does not dispatch a second image, and a failure is visible. Record observed conditions and costs. The six-minute encounter target remains unmeasured.

Agree an operator-controlled retry/end policy and a correction path for conflicting later evidence before claiming a complete live flow. Choose retention and public-rendering approval before persisting real participant data. Keep raw audio and real transcripts out of Git. Local fixtures do not establish provider readiness or consent for an external demonstration.
