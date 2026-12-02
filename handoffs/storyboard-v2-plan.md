# Storyboard V2: plan (December 1, 2026)

Source: "Version 2_Our Table Storyboard-selection.pdf" (Revised flow after QA, "All five questions, start to finish"). Parth asked for these changes to be planned and built.

## What changes

| Storyboard frame | Built as |
| --- | --- |
| Screen seen from above; A at the top facing down, B at the bottom | Face-to-face table. The top half is A's side, turned 180° so it faces A; the bottom half is B's. Replaces corner seating as the default. Corner seating stays at `/table-mode?layout=corner` until submission, as a fallback. |
| Each person's place setting: folded triangle napkin and fork on the left, knife and glass on the right | Drawn per seat in the existing gouache-and-pencil style. It stays put until the naming. |
| A's plate orange, B's plate blue | Solid painted plates in those two colours. |
| 01 Microphone permission | A see-through overlay over the faded table, one line facing each person. Staff tap Allow before the pair sits down, which opens the microphone. |
| 02 The first note teaches the gesture | Each plate holds a pile of post-it notes. The top note is the instruction, with a moving arrow. Sliding it away reveals Q1. There is no tutorial screen. |
| 03 Each slides when ready; the next waits, dimmed | Each person slides their own note. Their next note waits, dimmed, until the other person has slid too; then both light up together. The pile gets visibly thinner. |
| 04–07 Glow = that person is speaking | A plate glows in its colour while that seat's microphone hears speech, using per-seat levels from the receiver's two channels. |
| Safety net: a note can only be slid after both glows have lit for that question | Built for the spoken questions. If the microphone isn't on, notes slide freely. |
| Parth's hidden key | Right arrow or Page Down (what a presentation clicker sends) moves both seats on one note; on the finished card it clears the table. |
| Q2 and Q4 recorded; Q1 and Q3 not | The microphone transcribes during Q2 and Q4 only. Each phrase goes to the seat whose channel was louder while it was spoken. No typing and no Done buttons. |
| Q4 "the AI hears them and uses them to decide what matters most on the plate" | The dish is composed after Q4. Each meal memory is sent with what the other person said stayed with them. |
| 08 Two colours become one plate | The orange and blue plates slide to the middle and merge into one white plate. The two colours bleed in as gouache, then the dish fades in once Claude has drawn it. Each person's last note waits at their edge. |
| 09 Typed together, like a shared doc | The cutlery clears and an on-screen keyboard slides in at each edge. There is one shared name with two live cursors (orange and blue); each letter keeps its writer's colour. The name line is shown twice, once facing each person. Both slide their last note to accept. |
| 10 The named plate | A white plate with the dish and a painted rim in both people's colours and the matched artwork's colour. Beside it: the name in Caveat, each person's foods in their colour, and the matched MoMA work with its title, artist and year. There is a link to all credits and public-domain references. |
| Credits link | A new `/credits` page listing every public-domain image and reference behind the art style, and how MoMA works are matched and credited. |

## Kept from the current table
- Claude Haiku 5.5 dish drawing (the authored food library), the $1.50 ledger, MoMA matching, browser speech, the passcode host on Render and the offline replay.
- Consent: nothing is kept unless both choose. On the finished card each person's last note asks to keep the plate. If both slide it, the plate is saved and the QR keepsake appears (local table only; the hosted copy saves nothing).

## Not in this pass
- **Live captions and translation (frames 04, 05, 09).** These need language detection and per-phrase translation; Chrome's recognizer listens in one language at a time. This is the next piece to build. Until it ships, nothing extra shows on screen, which matches the storyboard whenever both people share a language.
- **Earlier pairs' dishes and the museum rim borders.** The storyboard has no open table area for earlier dishes, and its plates are solid orange and blue. Both stay in corner seating only.

## Order of work
1. Pure logic with tests: note gating and the safety net, phrase attribution, and the shared two-cursor name.
2. Face-to-face table: settings, plates, note piles and the slide gesture, glow, and the microphone overlay.
3. Recording during Q2 and Q4, and the dish composed after Q4.
4. Merge, naming keyboards and the finished card with MoMA and credits.
5. The replay rewritten for the new flow (public site and backup video), then checks at 1920×1080 and 1280×800.

## December 2: Alfonssette's drawings (D38)
Alfonssette's build guide (a storyboard artifact with every scene composed from the real drawings) replaced the SVG pieces. Built: placemats, white plates that take their painted rims at Q3, drawn glow rings, cutlery, napkins and cups, a drawn note per question with the arrow on the first, the shared plate fading in at the centre, one name line, and the finished screen with the MoMA work in a drawn frame. Files are in `web/public/table` (see its README).

Open with Alfonssette:
- Seat A's instruction note is a long strip, unlike every other note. The table shows it wider so the text fits.
- The shared plate exists only with an example dish drawn in it, at 256 px. The table uses its rim with a white centre; a full-size empty shared plate would be sharper.
- One name line faces seat B, as drawn. Seat A reads it upside down while typing.
