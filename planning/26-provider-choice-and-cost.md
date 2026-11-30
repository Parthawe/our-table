# Provider choice and pilot budget

Checked November 30, 2026. Parth selected Deepgram Nova-3 Multilingual, Claude Sonnet 5.5, and FLUX 3 Image, with a $5 pilot usage ceiling. He explicitly withheld permission to connect services or make paid calls. Account setup instructions remain guidance for Parth; no account settings, credentials, paid requests, subscriptions, or app changes were made by the assistant.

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

Proposed sprint ceiling: **$40 of total API usage**, covering a planning scenario of 100 visitor pairs, 20 complete rehearsals, 20 extra 1K art tests, and some margin. The **$5 pilot usage ceiling is now approved**; the $40 sprint ceiling is not. No ceiling is enforced in the current sample app, and no live use is authorized yet. A lower visitor count should cost less. Hardware, hosting, public storage, taxes, and upfront account credit minimums are excluded. A $5 usage approval is not authorization to buy larger minimum credit packages.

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

Existing funded/credited API accounts and the actual microphone/display available. The pilot ceiling is $5 total across all providers, including credit-funded requests and retries. Provider keys should be configured through an appropriate local secret mechanism later, never pasted into the shared planning files or Google Doc. This selection does not authorize that configuration.

## Account preparation walkthrough

Account/key names below are recommendations, not existing resources. Keep generated secrets in a password manager until connection is separately authorized. Do not run provider quickstarts or playground generation during preparation.

| Provider | Account and project | Key to create | Proposed pilot allocation |
| --- | --- | --- | --- |
| Anthropic | Claude Console organization; new non-default workspace `Our Table Pilot` | Workspace-scoped Developer API key `our-table-pilot-local`; not an Admin key | $1.50 |
| Deepgram | Deepgram Console; project used solely for the pilot where practical | Project key `our-table-pilot-local`, with `usage:write` for transcription and short expiry | $2.00 |
| BFL | Dashboard organization; project `Our Table Pilot` | Project API key `our-table-pilot-local` | $1.50 |

These allocations sum to the approved $5 usage ceiling. They are operating limits, not instructions to purchase those amounts of credit.

**Anthropic:** [Workspaces](https://platform.claude.com/settings/workspaces) → create/select the new workspace. [Spend limits](https://platform.claude.com/settings/spend-limits) → Workspace limits → select it → set a $1.50 monthly limit if the UI accepts it. If it rejects that amount, do not silently increase the pilot budget. [API keys](https://platform.claude.com/settings/keys) → select this workspace → Create key. Set expiry after the pilot if offered. Billing → auto-reload off. Check existing/claimable credits without purchasing or linking a new organization by assumption. [Workspace documentation](https://platform.claude.com/docs/en/manage-claude/workspaces).

**Deepgram:** [Console](https://console.deepgram.com) → project selector → Settings → API Keys → Create a New API Key. Choose transcription permission `usage:write` where granular scopes are offered; if only broad role presets appear, review their permissions before creating an unnecessarily privileged key. Set expiry after the pilot. Check the balance and turn off auto-load/auto-reload if enabled; avoid a paid upgrade if trial credits suffice. The official documents reviewed do not establish a self-serve $2 hard project cap. Record $2 as our application allocation, not a configured provider limit. Opt-out and its tariff still need confirmation before any voice transmission. [Key instructions](https://developers.deepgram.com/docs/create-additional-api-keys), [billing terms](https://deepgram.com/terms).

**BFL:** [Dashboard](https://dashboard.bfl.ai) → choose organization → create/select project → API → Keys → Add Key. Organization API → Credits → Automatic top-up off. The credit pool is shared across that organization's projects. The reviewed documentation describes project usage tracking, not a hard $1.50 project limit. A separate project alone does not ring-fence the credit balance. Don't purchase credits until the actual minimum is known. [Keys](https://docs.bfl.ai/account_management/organizations_projects), [credit controls](https://docs.bfl.ai/account_management/credits_billing).

Provider settings do not establish a combined lifetime $5 stop. Before a later live pilot, implement and verify a durable local ledger that reserves maximum request costs, counts in-flight work and credit-funded usage, and blocks requests beyond the remaining provider/total budget. Until then the app stays sample-only. Monthly provider limits can reset December 1; the pilot's cumulative $5 allowance must not reset with them. Usage alerts, request-rate limits, and disabled auto-top-ups are not substitutes for this ledger.

Future server-only variable names: `ANTHROPIC_API_KEY`, `DEEPGRAM_API_KEY`, `BFL_API_KEY`. Do not add actual keys to this document, Git, a Google Doc, browser code, or any `NEXT_PUBLIC_` variable. No environment file was created during this walkthrough.
