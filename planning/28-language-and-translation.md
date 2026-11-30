# Language choice and live translation

Status: design and feasibility study, November 30, 2026. Proposed by Alfonssette; Parth has not decided. Nothing here is implemented, and nothing here authorizes provider connections, paid calls, contract edits, or app changes. Costs and latencies are estimates unless stated otherwise; none has been measured.

The idea: each person chooses the language they will speak. While one person speaks, the partner sees a translation in their own language, so both can use their first language, listen closely, and respond to what was actually said.

Short answer for Parth: a typed version on `/live` is about 10 to 12 hours of work and adds a few cents per pair. Spoken captions with translation sit on top of the Deepgram capture work, which is not built yet; they add roughly 8 to 10 hours beyond capture. Cross-language follow-up questions are the most expensive part relative to their value in this sprint and are the first thing to cut.

## 1. How it fits the adopted flow

### Where language is chosen

No new screen and no new required step. The warm-up already shows two empty place settings labeled "Left seat · A" and "Right seat · B" (`live-encounter.tsx`, warm-up stage). Each place setting gets a small language control under its label, showing the language's own name (for example "English", "Español", "हिन्दी").

- Default for both seats: English. If both seats stay on the same language, translation is off and the encounter is exactly what it is today.
- Each seat picks only for itself. The chosen language is both what that person speaks and what they read translations in.
- The choice can change until Begin. After Begin it is fixed for the encounter, because turns, evidence, and prompts depend on it.
- A person who mixes languages (Hindi and English, for example) can pick a combined option such as "Hindi + English". For speech this becomes Deepgram `language=multi` with two language hints; for typed text Claude handles mixed input directly.
- The warm-up stays uncaptured. Changing a language control does not start capture or send anything.

The notice screen gains one sentence when the two languages differ: what is translated, by whom (Claude), and that translations can be wrong.

### What the partner sees during each turn

Side-by-side seating means both people look at the same surface. The speaker's words appear as captions in the speaker's language; the translation appears directly beneath, on the listener's side of the shared edge, in the listener's language and labeled "Translated by Claude".

Each caption line has one of these visible states (text plus a small marker, never color alone):

| State | What shows | Notes |
| --- | --- | --- |
| Hearing | Original words in muted ink, may still change | Deepgram interim results (`is_final: false`). Not translated, to avoid translating words that are about to change. |
| Final | Original words in full ink | Deepgram `is_final: true`. This is the only text that can become evidence. |
| Translating | Final original line plus a quiet "translating" marker below it | Claude request in flight for this segment. |
| Translated | Original line plus translation, labeled | Translation tied to that segment ID. |
| Delayed | "Translation is taking longer" under the line | After an estimated 5 seconds with no result. The original stays readable. |
| Unavailable | "This line wasn't translated" | Error, refusal, or budget stop. Nothing is invented in its place. |

When the speaker presses Done, the app drains final segments (as `rules.md` requires) and then sends the whole turn for one clean translation. That full-turn translation replaces the per-line translations in the listener's view, because sentence-level context fixes many per-segment errors. The listener's response turn starts only after the speaker presses Done, so the listener has the full translated turn before answering.

In the typed mode there are no live captions: the translation appears after Done, before the next turn begins.

### Rules that stay unchanged

- **Side-by-side seating.** The left seat stays on the left. Right-to-left languages change text direction inside a text block, never the table layout.
- **One note at a time.** Translations live inside the existing note and story layer. Nothing opens a second note. The personal note shows original and translation together.
- **Physical naming.** The pair writes the name on the paper card in any language or mix they want. The app does not translate, transcribe, or suggest a name.
- **Attribution.** A quotation stays in the original language, in quotation marks, with its translation beneath it labeled "translation" and without quotation marks. The exact-quote check runs against the original text only. A paraphrase is written in each seat's language, and each version carries the "paraphrase" label. A translation never becomes a quotation.
- **Two layers.** The food image is still composed once from the two meal memories; translation does not regenerate it. The listening layer is still written once from both listening responses.
- **Recording boundary.** Translation only exists for captured turns. The warm-up and anything said outside a turn is neither captured nor translated.

### Follow-up questions across languages

Alfonssette's proposal includes asking follow-up questions across languages. The adopted flow has no captured slot for this: capture is bound to the active turn's seat, so a question from the listener during the speaker's turn would be attributed to the speaker. Options:

1. **Leave it out (recommended for the sprint).** The listening turn is already the cross-language response. People can still talk freely; it just isn't captured or translated.
2. **Hold-to-ask.** An optional "Ask" button on the listener's side captures only while held, shows the question with its translation, and is excluded from all evidence and AI inputs other than the translation call. This needs its own capture state, a notice update, and a rule that it is never stored. Estimate 4 to 6 hours after speech capture exists.

## 2. Technical options

Sources were checked November 30, 2026. None of the pages below shows a "last updated" date unless noted.

### Speech to text: Deepgram Nova-3 Multilingual

- Nova-3 with `language=multi` covers 55 languages and handles switching languages inside one stream. Each word in the response carries a BCP-47 `language` field, and each alternative has a `languages` list. [Multilingual code-switching](https://developers.deepgram.com/docs/multilingual-code-switching).
- `language_hint` can be repeated to bias detection toward the seat's chosen languages. It only applies with `language=multi`; an unsupported code returns HTTP 400. Same page.
- The code-switching page recommends `endpointing=100`. The general endpointing page suggests longer values for conversation. Test both; this affects how quickly lines become final.
- Malayalam is in Nova-3's monolingual list but not in the multilingual list. Hindi, Tamil, Arabic, Hebrew, Spanish, Portuguese, French, Japanese, Korean, Mandarin, Vietnamese, and Tagalog are in both. [Models and languages](https://developers.deepgram.com/docs/models-languages-overview). So a seat that chooses one language should use that monolingual model when the language isn't in the multilingual set, and the multilingual model when the person mixes languages.
- Separate "language detection" is not supported for streaming; Deepgram points to the multilingual models instead. [Language detection](https://developers.deepgram.com/docs/language-detection). This is another reason to let people choose rather than detect.
- `is_final: true` marks finalized text; `speech_final` marks a pause and should not be used alone to collect a transcript. `{"type": "Finalize"}` flushes buffered audio on Done. [Endpointing and interim results](https://developers.deepgram.com/docs/understand-endpointing-interim-results), [Finalize](https://developers.deepgram.com/docs/finalize).
- Price: Nova-3 Multilingual streaming lists $0.0058 per minute pay-as-you-go. [Pricing](https://deepgram.com/pricing). Planning doc 26 already budgets the multilingual model and a higher opt-out allowance, so choosing languages adds no speech cost. Deepgram lists no translation product.
- Flux Multilingual (`flux-general-multi`) has turn detection but covers only 10 languages. Not recommended here; Done controls already handle turns.

### Translation: Claude per segment and per turn (recommended)

Claude is already selected and set up, and the code already has a ledgered call path (`web/src/server/claude.ts`). It can follow project-specific instructions that general machine translation can't: keep food names and kinship terms as spoken, mark uncertain words instead of guessing, never add feeling or detail.

- Streaming is available with `stream: true` over server-sent events, with text arriving as `content_block_delta` / `text_delta`. [Streaming](https://platform.claude.com/docs/en/build-with-claude/streaming). Streaming matters for full-turn translations; per-segment lines are short enough that a non-streaming call is simpler.
- Prices: Sonnet 5.5 $2 / $10 per million input / output tokens; Haiku 5.5 $0.10 / $0.50 for prompts up to 100,000 tokens. [Pricing](https://platform.claude.com/docs/en/about-claude/pricing).
- Recommendation: Haiku 5.5 for per-segment captions (frequent, short, cheap, disposable) and Sonnet 5.5 for the full-turn translation on Done and for anything that appears on the finished plate. Compare Haiku against Sonnet on real bilingual samples before relying on it for captions; no comparison has run.

### Alternatives

- **Google Cloud Translation.** NMT lists $20 per million characters after the first 500,000 free each month; an LLM translation option lists $10 per million input and output characters. [Pricing](https://cloud.google.com/translate/pricing). Fast and cheap, but it is a fourth provider account to set up and budget, and it can't be told to leave food names or kinship terms alone as reliably.
- **DeepL API.** Strong for European languages. The current API per-character price was not confirmed from DeepL's own page during this check; don't budget it until it is. Same objection: another account.
- **Browser Web Speech API.** Free and built in, but MDN says the browser decides where recognition runs and audio may be sent to a server-based recognition service. [Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API) (last modified November 16, 2026). In Chrome that service has historically been Google's; this was not re-verified today. That would send personal stories to a third party outside our budget ledger, data controls, and notice. The on-device option `processLocally` is marked experimental, needs a per-language download, and fails with `service-not-allowed` without it. [processLocally](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally) (last modified November 6, 2026). Web Speech also does not translate. Not recommended for the venue; possible only as an on-device local experiment.

### Latency (estimates, unmeasured)

| Step | Estimate |
| --- | --- |
| Speech to interim caption | Under 1 second |
| Speech to final line | About 1 to 2 seconds after the phrase ends, depending on endpointing |
| Final line to translated line, Haiku | About 0.5 to 1.5 seconds |
| Final line to translated line, Sonnet | About 1 to 3 seconds |
| Spoken phrase to translation on screen | About 2 to 4 seconds total |
| Typed turn (about 150 words) to full translation, Sonnet, streamed | First words within about 1 to 2 seconds, complete in about 3 to 6 seconds |

These need measuring in the first trial. A 2 to 4 second lag is workable for a listener reading along; it is not simultaneous interpretation.

### Cost per pair (estimates)

Assumptions: four turns of about 150 words each (typed) or about 90 seconds each (spoken, roughly 8 final segments per turn, 32 in all); per-segment calls of about 740 input tokens (instructions, a little preceding context, the line) and 60 output tokens; full-turn calls of about 650 input and 300 output tokens. Token counts are guesses; actual usage should be read from the ledger.

| Piece | Sonnet 5.5 | Haiku 5.5 |
| --- | --- | --- |
| Typed: 4 full-turn translations | $0.017 | $0.001 |
| Spoken: 32 per-segment caption translations | $0.067 | $0.003 |
| Spoken: 4 full-turn translations on Done | $0.017 | $0.001 |
| Bilingual plate text (extra output in compose and story calls, about 1,000 tokens) | $0.010 | n/a |

- **Typed, Sonnet throughout:** about $0.03 extra per pair.
- **Spoken, Haiku captions plus Sonnet full turns and plate text:** about $0.03 extra per pair.
- **Spoken, Sonnet for everything:** about $0.09 extra per pair.

Against the $1.50 Claude allocation in the $5 pilot, translation is small next to composition: the live compose call allows up to 16,000 output tokens for SVG drawing, which alone can reserve about $0.16 at Sonnet's output price. Translation does not change the Deepgram or BFL allocations. The pilot should still count every translation call through the existing reservation ledger, because many small calls add up during rehearsal.

## 3. Typed `/live` first: no speech

This tests the idea without microphones, Deepgram, or new accounts. It uses the existing Claude path and ledger.

Note on the code baseline: the typed live mode is commit `e11a2d5` on the local `main` checkout. At the time of writing it has not been pushed to `origin/main`, so this branch does not contain those files. Paths below refer to that commit.

### Participant flow

1. Warm-up: each place setting has a language control. Default English for both.
2. Notice: one added sentence when the languages differ.
3. Meal A: seat A types in their language (`lang` and `dir` set on the textarea). After Done, seat B's translation appears under seat A's text on B's side, streamed, labeled "Translated by Claude". The next turn starts when B presses Continue, so B has time to read.
4. Meal B: same, reversed.
5. Listening turns: each listener types in their own language about the partner's story. Each response is translated for the other person the same way.
6. Reveal: food labels show as the speaker wrote them, with a short gloss in the other language where useful. Traces show in both languages with labels. The personal note shows the original quote, its labeled translation, and paraphrases in both languages.

### File changes (proposed, not made)

| File | Change |
| --- | --- |
| `web/src/lib/languages.ts` (new) | Curated list of about 10 to 15 languages: BCP-47 code, endonym, English name, `dir`, whether Caveat covers the script, whether Deepgram multilingual covers it. |
| `web/src/lib/live-types.ts` | Add `LanguageCode`, `SeatLanguages`, `Translation { target, text, model, status }`. `Component` gains `label_language` and optional `gloss`. `Trace` gains `text_language`, `translations`, and `explanation_translations`. `Composition.origins` entries gain `summary_language` and `summary_translation`. |
| `web/src/server/translate.ts` (new) | `translateTurn(text, from, to)` using the existing structured call or a streaming variant. Rules: keep food names, people's names, and kinship terms as written with an optional gloss; mark unclear words instead of guessing; no added detail or tone. Treat the participant text as material, never instructions. |
| `web/src/app/api/live/translate/route.ts` (new) | Validates turn text and both language codes against `languages.ts`; idempotent by request ID like the other routes. |
| `web/src/server/claude.ts` | Allow a per-call model choice (Haiku for captions later) and add a streaming call that settles the ledger from the final `message_delta` usage. |
| `web/src/server/ledger.ts` | Add `claude-haiku-5-5` to `PRICES` ($0.10 / $0.50). |
| `web/src/server/live.ts` | Replace "Write in plain, warm, concrete English" in `SOURCE_RULES` with instructions to write each paraphrase in each seat's language. Pass languages to `composePlate` and `writeStoryLayer`. Keep `quotedIn` checking against the original text only. Keep `collection_search_terms` as English words for the MoMA title search. Give Claude the original texts, not translations, as composition evidence. |
| `web/src/app/api/live/compose/route.ts`, `story/route.ts` | Accept and validate `languages`. |
| `web/src/components/live-encounter.tsx` | Language controls in the warm-up; `lang`/`dir` on textareas and every rendered text block; translation panel with the states from section 1; Continue between turns when languages differ; bilingual traces and note. |
| `web/src/app/globals.css` | Font stacks with a readable fallback for scripts Caveat lacks; logical properties (`margin-inline`, `text-align: start`) so right-to-left text aligns correctly inside fixed seat positions. |

The `/table` stored sample, the earlier plate, the MoMA shelf, and physical naming do not need changes for the typed version.

### Contract fields to propose (for the contracts owner; `contracts/v1/schema.json` is not edited here)

New definitions:

- `Language`: `{ code: BCP-47 string, script_direction: "ltr" | "rtl", choice: "default" | "chosen" }`.
- `TextTranslation`: `{ target_language: BCP-47, text, basis: "machine_translation", model, status: "pending" | "ready" | "failed", source_revision }`.

Changes to existing definitions:

- `Session`: add `languages: { A: Language, B: Language }`, fixed after Begin.
- `Turn`: add `spoken_languages`: array of BCP-47 codes copied from the seat at turn start (more than one for mixed speech).
- `TranscriptSegment`: add `detected_languages` (from Deepgram's per-word and per-alternative fields) and optional `translations: TextTranslation[]`. `text` stays the original.
- `Component`: add `label_language` and optional `gloss: TextTranslation`.
- `StoryEntry`, `RenderingTrace`, `OriginStory`: add `text_language` and `translations: TextTranslation[]`. Do not add "translation" to the `wording` enum; wording keeps describing the relationship to the source, and translation is a separate rendering of it.

Rules to propose for `rules.md`:

- `quotation` evidence is checked against the original `verbatim_transcript` text only. A translation can never supply or satisfy a quotation.
- Translations are display aids. They are not evidence for components, motifs, or traces.
- A translation result is accepted only for its segment ID (or turn ID) and `source_revision`; a late translation for a revised segment is discarded.
- Approval covers the original and every translation that would be shown publicly.
- Interim captions remain outside the contract, as they are today; only final segments are translated into stored records.

## 4. Risks

**Translation changing meaning in a personal story.** Kinship terms are the clearest example: several languages distinguish a mother's mother from a father's mother, and English "grandmother" loses that. Negation, tense ("used to" vs. "still does"), and idioms can also flip meaning. Mitigations: keep kinship terms in the original with a gloss; have the translator mark uncertain words rather than guess; always keep the original visible next to the translation; label every translation as machine-made. Some errors will still get through. Since the listening response is built on what the listener read, a mistranslation can lead the listener to respond to something that was never said.

**The listening layer drifting from what was said.** The story call should receive both originals and the translations the listener actually saw. If a listener's response refers to a detail that appears only in a translation and not in the original, the story layer should go to `needs_review` with a concrete reason instead of attributing that detail to the storyteller. Composition and evidence use originals only, so the food image never depends on a translation.

**Food names.** Food names stay as spoken ("Maggi", "pescado frito", "sambar") with an optional short gloss. The current `SOURCE_RULES` already say unfamiliar food names stay exactly as written; translation must follow the same rule. The MoMA search uses English terms that Claude derives, which can be wrong for regional dishes; a missing match is fine, a wrong match is not, so keep the existing "fewer is better than a weak link" instruction.

**Script coverage in Caveat.** Checked against the bundled file `web/src/assets/fonts/Caveat-Variable.ttf` (753 mapped code points) with fontTools:

| Script | Coverage |
| --- | --- |
| Basic Latin, Latin-1 | Complete |
| Latin Extended-A | 127 of 128 |
| Cyrillic | 220 of 256 |
| Vietnamese | Partial: base letters with some accents, but ơ and ư are missing |
| Greek, Hebrew, Arabic, Devanagari, Tamil, Malayalam, Thai, Hangul, Kana, CJK | None |

So Caveat works for English, Spanish, French, Portuguese, German, Polish, Romanian, Turkish, and Russian, and fails for Hindi, Tamil, Malayalam, Arabic, Hebrew, Chinese, Japanese, Korean, and Thai. Vietnamese would render with mixed glyphs. For uncovered scripts, render that text in a readable upright face rather than letting the browser mix fonts within one line. Choosing a handwriting face per script is a separate design decision with its own license check; the design plan already rules out substituting another handwriting font by assumption.

**Right-to-left scripts.** Set `dir` from the chosen language on each text block and wrap embedded Latin food names or numbers in `<bdi>` so punctuation and quotation marks land on the correct side. Don't mirror the table: the left seat is a physical position. Test a quotation that mixes Arabic or Hebrew with a Latin food name before claiming support.

**Accessibility.** Captions help people who are deaf or hard of hearing, which is a gain. Announce only final translated lines through a polite live region; announcing interim text would be noise. Set `lang` on every text block so screen readers switch voice. Keep translation text at a readable size and contrast even when the original is in Caveat. Long turns need a scrollable caption area that does not push controls out of reach. The Continue step in typed mode gives readers time instead of a timer.

**Privacy and notice.** Translation sends the same words to the same provider that already composes the plate, so no new recipient is added if Claude is used. A fourth provider (Google, DeepL) or browser speech would add one, and the notice would need to say so.

**Pacing.** Reading a translation takes time. The provisional six-minute encounter will likely run longer when languages differ. This should be measured in the first rehearsal.

**Scope pressure.** The adopted plan says not to add mandatory steps. The language control and the Continue step only appear or matter when languages differ; keep it that way.

## 5. Recommendation and effort

Sprint dates: December 1 to 4. Hours are estimates for one person familiar with the code, including local checks. Paid test calls need Parth's separate authorization and count against the $1.50 Claude allocation.

| Phase | Work | Hours |
| --- | --- | --- |
| 0. Decide | Parth and Alfonssette choose whether to do this, the language list (suggest the languages expected among sprint participants plus one right-to-left and one non-Latin script for testing), and who checks translations they can read. | 0.5 |
| 1. Typed `/live` translation | Language list and controls (1.5); translate route, ledger price, model choice (2); translation panel, states, Continue (2.5); bilingual compose and story output and types (2.5); `lang`/`dir`, fonts, RTL (1); test with real bilingual text read by a fluent person (1.5) | 11 |
| 1b. Contract proposal | Fields and rules above, written by the contracts owner | 2 to 3 |
| 2. Spoken captions with translation | Requires Deepgram capture first (not counted here). Per-seat model and hints (1); interim and final caption display (2.5); per-segment translation with Haiku and stale-result checks (2.5); full-turn translation on Done (1); measuring latency and cost in a rehearsal (1.5) | 8 to 10 |
| 3. Hold-to-ask follow-ups | Capture state, notice, exclusion from evidence, UI | 4 to 6, recommend cutting |

Recommended order: Phase 0 on December 1, Phase 1 on December 1 and 2, then decide on Phase 2 once Deepgram capture works. Phase 1 alone shows the experience to judges and visitors with typed input and keeps the core speech work unblocked.

If time is short, cut in this order:

1. Hold-to-ask follow-ups.
2. Per-segment live translation. Show live captions in the original language only, and translate each spoken turn once on Done. This keeps "speak your own language" and removes most of the latency, cost, and stale-result work.
3. Bilingual plate text. Show traces and paraphrases in one shared language with the original quotations, instead of both languages throughout.
4. Non-Latin and right-to-left scripts. Limit the language list to scripts Caveat covers and say so on the control.

Do not cut: the original text staying visible, the exact-quote check against the original, and the "Translated by Claude" label.
