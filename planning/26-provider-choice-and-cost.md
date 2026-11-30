# Provider choice and cost proposal

Checked November 30, 2026. Recommendation for discussion, not an adopted provider contract or permission to connect. No accounts, credentials, paid requests, subscriptions, or app changes were made.

## Recommended first trial

| Job | Proposed provider | Reason to trial it |
| --- | --- | --- |
| Live captions and finalized turns | Deepgram Nova-3 Multilingual | Streaming transcription and explicit finalization fit the existing Done controls. Test multilingual food names and accented English. No claim of measured accuracy yet. |
| Meal composition and listening interpretation | Anthropic Claude Sonnet 5.5 | One structured composition response after both memories; one separate story-layer response after listening. Check meaning and evidence as well as JSON shape. |
| One shared food illustration | Black Forest Labs FLUX 3 Image, 1K square | Predictable per-image billing and a documented asynchronous job flow. This is a candidate for the existing illustrated direction, not a verified aesthetic match. |

Use one mono audio input, four deliberately attributed turns, and server-side keys. A/B comes from the active turn; it is not inferred from voice identity. Diarization does not establish which physical seat spoke, and is unnecessary for this first controlled-turn trial. Both people must still avoid overlapping speech.

The participant-facing artwork should contain food and composition only. Render Caveat text, personal explanations, and later listening traces in the app. Send the image provider a short visual brief rather than full family stories. Do not treat a generated ingredient as a fact about a family recipe.

## Price basis

USD, excluding tax. Public prices checked on November 30; confirm them again before sending requests.

- Deepgram lists promotional Nova-3 Multilingual streaming at **$0.0058/minute**, before optional add-ons. Six total processed mono minutes cost **$0.0348** at that rate. Keyterm prompting adds $0.0013/minute; diarization adds $0.0020/minute. See [pricing](https://deepgram.com/pricing).
- Deepgram requests participate in model improvement by default. Propose `mip_opt_out=true` for personal stories, as documented in [its data controls](https://developers.deepgram.com/trust-security/your-data). The current public pricing table does not establish the opted-out account tariff. Reserve **$0.02/minute**, or **$0.12 per pair**, for planning; this is an allowance, not a verified opt-out quote. Confirm the tariff before live use.
- Sonnet 5.5 lists **$2/million input tokens and $10/million output tokens**. Assume **6,000 input and 4,000 billable output tokens total across two calls**, including system/schema repetition and any billed thinking: **$0.052 per pair**. This token allowance is unmeasured. Use output limits and inspect actual usage. See [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing).
- FLUX 3 Image lists **$0.048 per 1K image**, **$0.10 per 2K image**. Use the current list price, not the expired October launch offer. See [BFL pricing](https://bfl.ai/pricing).

With six captured minutes, two Claude calls, and one 1K food image, the public-base calculation is **$0.1348 per pair**. Replacing speech with the conservative opt-out allowance gives **$0.22 per pair**. Round the operating allowance to **$0.25 per pair**. These figures assume no retries, no reference-image additions, no external tools/search, and no additional image variants.

| Complete pairs, including rehearsals | Rounded 1K allowance |
| --- | --- |
| 1 | $0.25 |
| 20 | $5.00 |
| 50 | $12.50 |
| 100 | $25.00 |

At 2K, reserve $0.30 per pair. An extra 1K image attempt adds $0.048 at the current price; never retry an ambiguous submission before checking the existing job. All development calls count toward the same project budget.

Proposed sprint ceiling: **$40 of total API usage**, covering a planning scenario of 100 visitor pairs, 20 complete rehearsals, 20 extra 1K art tests, and some margin. Proposed first pilot ceiling: **$5**, counted within that $40. Neither ceiling is approved or enforced yet. A lower visitor count should cost less. Hardware, hosting, public storage, taxes, and upfront account credit minimums are excluded.

## Usage cost versus cash needed

Deepgram currently advertises $200 of introductory credit; actual account eligibility/balance is unverified. Do not subtract it from the estimate yet. BFL sells API credits separately from model self-hosting licenses; do not buy a monthly model license for this hosted-API trial. Minimum top-ups have not been verified in the intended accounts.

Correction to the earlier blanket subscription assumption: Anthropic now documents claimable API credits for eligible Max, Ultra, and Team plans. Max lists $100/month and Ultra $200/month. New subscribers must wait seven days; claiming requires linking an eligible Console organization. The sprint-provided plan and its eligibility are still unverified. These are distinct from organizer-provided API credits. See [subscriber API credits](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers). An account activated November 30 must not be assumed to provide these credits by December 4.

The cash needed may exceed usage because of prepayment minimums, or be lower because of existing credits. Confirm accounts, balances, credit expiry, rates, and top-up minimums before quoting an upfront payment. No new subscription is recommended merely to obtain credits for this small workload.

## Alternatives worth keeping

- **Claude Haiku 5.5:** cheaper extraction candidate. At the same assumed tokens and the published short-context rates ($0.10/million input, $0.50/million output), the two calls cost $0.0026. Savings versus Sonnet are about five cents per pair. Start with Sonnet, then compare source fidelity before switching. No paid comparison has run.
- **FLUX 3 Image Klein:** lists $0.009 for 1K. Savings are $0.039 per plate; visual style and inclusion of both foods need testing before choosing it.
- **OpenAI image generation:** a candidate if an existing funded account or a style test favors it. Its current pricing is token-based, so do not assign a fixed per-image price without selecting the model/settings and estimating image tokens. See [image pricing](https://developers.openai.com/api/docs/pricing). Keep it as an alternative rather than adding another account immediately.

## Implementation order after a separate connection decision

1. **Budget and account preflight.** Confirm providers, available credits, exact Deepgram opt-out rate, and a total ceiling. Disable automatic top-ups where possible. Use a server-side reservation ledger plus provider limits; alerts alone are not a hard stop. Count in-flight requests against the budget.
2. **Capture and transcript trial.** Keep the warm-up entirely uncaptured. Start only after notice/Begin and a successful microphone start. Bind every audio stream to session, slot, question, and turn. Done pauses that turn and drains final segments before advancing; don't wait only for a `from_finalize` flag, which Deepgram says is not guaranteed on an empty buffer. Stop the device tracks after the last listening turn. Test actual food names, accents, silence, noise, and a permission denial. See [Finalize](https://developers.deepgram.com/docs/finalize).
3. **Composition trial.** After both meal turns are final, ask Claude for evidence-linked components and a visual prompt. Validate against a provider-compatible output schema and then the existing application rules. Structured JSON does not prove source fidelity. Check uncertainty and missing evidence before submitting artwork. See [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
4. **One image job.** Save the session, frozen meal revision, submission state, and provider job ID durably before allowing retry/reload. Poll the original job; download the successful asset to controlled storage. BFL's result URL expires after one hour, so it is not a keepsake URL. See [job flow](https://docs.bfl.ai/flux_3/flux3_image_generate).
5. **Listening and reveal.** Collect both responses while the image job runs. Ask Claude for the independent story layer using both memories and listening evidence. Combine it with the single image. If the image is late, show genuine completed traces and truthful status; don't add a mandatory filler question. A later contradiction goes to review rather than silently generating another plate.
6. **Measured pilot.** First use consented team voices and synthetic visual prompts. Log durations, token/audio usage, image cost, stale-result behavior, and wait after final listening without putting stories in routine logs. Check reload doesn't charge twice, capture actually stops, and notes retain A/B attribution. Only then settle operating limits and public saving/approval.

For the first local trial, a small private local job ledger and asset directory are sufficient proposals; no hosted database or deployment is required just to test the pipeline. Neither is implemented by this planning work. Public archive access, QR delivery, participant retention/deletion, venue hardware, and a non-speech route remain separate decisions.

## What we need from Parth next

Existing funded/credited API accounts, the preferred total usage ceiling, and the actual microphone/display available. Provider keys should be configured through an appropriate local secret mechanism later, never pasted into the shared planning files or Google Doc. This proposal does not authorize that configuration.
