# Trail Making Test — SPEC

- **Test id:** `trail-making`
- **Spec status:** Draft, 2026-11-06. Items marked ⏳ are working answers,
  **pending administrator approval**. Build with them; change them if the administrators say so.
- Decisions here follow `claude/assessment-app-brief.md` and `docs/DECISIONS.md`.

## Source and permission

- **Form and instructions:** NACC Uniform Data Set v4.0, Form C2 worksheets and
  instructions (January 2025), © University of Washington. NACC forms are
  research-only by default; **the administrators have NACC permission** to use this
  form in their practice. A copy of the permission goes on file before launch (roadmap 12.2).
- **The test itself:** from the 1944 U.S. Army Individual Test Battery.
- **Source file:** `Trail_Making_Test_Digitalize_2.pdf` (6 pages: instructions ×2,
  Sample A, Part A, Sample B, Part B).
- Norms are applied by the administrators outside the app. They should match this form version.

## What the client does

Clicks circles in order. The app draws a line from the last correct circle to each
new one. Part A is numbers (1 → 25). Part B alternates numbers and letters
(1 → A → 2 → B … → 13). Each part starts with an untimed practice sample.

| Page     | Circles | Order                      | Lines | Timed | Time limit |
| -------- | ------- | -------------------------- | ----- | ----- | ---------- |
| Sample A | 8       | 1 → 8                      | 7     | No    | —          |
| Part A   | 25      | 1 → 25                     | 24    | Yes   | 150 s      |
| Sample B | 8       | 1 → A → 2 → B → … → 4 → D  | 7     | No    | —          |
| Part B   | 25      | 1 → A → 2 → B → … → L → 13 | 24    | Yes   | 300 s      |

## Screen and layout

- Each page looks like the paper page: portrait, circles placed approximately as
  printed (by eye from the scans), with the "Begin" and "End" labels. Sample pages
  keep their box outline. Generally the same circle size as on paper.
- Circle positions live in one data file, with an entry per page, separate from the code.
- The page is scaled to fill the screen height in full screen and stays static:
  no scrolling, zooming or movement during a test.
- **A click counts only if it lands inside a drawn circle.** The whole circle counts,
  including its outline and the number inside it, with no invisible margin around it.
  Clicks outside every circle do nothing (not an error, not logged as a click on a circle).
- A click counts the moment the main button goes down. Right-clicks and two-finger
  taps do nothing.
- Each line runs from the outer edge of one circle to the outer edge of the next,
  so the numbers and letters stay readable.
- No hover highlight on circles. The mouse pointer becomes a hand over a circle (the same
  area a click counts in) only while clicks count, as a sign that a click will count.
- No timer, countdown, error text, help number or end/skip button on screen.
- If the screen is too small to show the page at a usable size, show a message
  instead of the test. ⏳ Too small means circles under 40 px across, which is about
  550 wide or 710 tall. Save the screen size with the result.

## Voice and arrows (no instruction text)

- **Trail Making is voice only.** There is no instruction screen and no instruction
  text on any page. The test starts directly on the Sample A page with the voice reading.
- On every page, the voice reads the instructions straight through. Where the script
  says to point, an arrow appears on that circle **after** the voice says it.
- **Samples' demonstration (W6):** after "then go to 2" (and each later "go to"), an arrow
  runs from the circle before to that circle. After about 0.8 s it gives way to a line
  that draws itself between them over about 0.6 s, in a lighter ink than the client's
  lines. With reduced motion turned on in the computer's settings, the line appears at
  once. The demonstration lines clear when clicks turn on, so the client draws every
  line of the sample themselves and the sample's score means the same as before.
- Each sample ends with "Go ahead." (W5). The arrow on End stays on screen during it,
  then clears as clicks turn on.
- If an arrow is ever the last thing before clicks turn on, it stays on screen for about
  1.5 s (one setting), then clears as clicks turn on.
- If the screen is too small when a page's instructions are due, they wait until it's
  big enough. If it becomes too small partway through, the voice stops, and that page's
  instructions start again from the top once the screen is OK.
- Nothing waits for a click during the instructions. Circles can't be clicked while
  the voice reads them. The client starts clicking when the voice finishes.
- The timed parts end their instructions with ⏳ "Begin.", after a 2-second pause. The
  timer starts when that clip ends.

## Flow

1. **Sample A page:** instructions with arrows → client completes the sample (untimed).
2. **Part A page:** instructions with arrows → "Begin." → timer starts → client
   completes the trail, or time runs out at 150 s.
3. ⏳ **Alphabet check:** done by the administrator before the test (see "Alphabet pre-test").
4. **Sample B page:** instructions with arrows → client completes the sample (untimed).
5. **Part B page:** instructions with arrows → "Begin." → timer starts → client
   completes the trail, or time runs out at 300 s.
6. `onComplete` returns the result. The sequence runner shows the wait screen.

Each finished page moves to the next automatically, after a short pause
(about 1.5 s; one setting). The source has no spoken line for these moves.
Practice rules are below. The administrator can end the test at any point from
the dashboard (see "Stopped by the administrator").

## Script

**Rule:** the NACC wording, word for word, except the ⏳ adaptations listed here.
The exact lines, with IDs, live in `script.json`. This section is the human-readable version.

### ⏳ Adaptations (pending administrator approval)

| #   | NACC wording                                                            | App wording                                           | Why                                                                                    |
| --- | ----------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| W1  | "Please take the pencil and draw a line"                                | "Please click to draw a line"                         | Clients click; there's no pencil.                                                      |
| W2  | "Please try not to lift the pencil as you move from one … to the next." | _(removed)_                                           | Doesn't apply to clicking.                                                             |
| W3  | _(none)_                                                                | "Begin." at the end of each timed part's instructions | The NACC test scripts have no start word. The administrators asked for "Go or Begin" (T4). |
| W4  | "[point to …]"                                                          | An arrow on that circle, after the words              | Stands in for the examiner's pointing.                                                 |
| W5  | _(none)_                                                                | "Go ahead." at the end of each sample's instructions  | The administrators asked for a cue to start (2026-11-20).                              |
| W6  | "[point to …]" after each "go to" on the samples                        | An arrow from the circle before to that circle, then the line drawn between them | The administrators asked to see 1 → 2 → 3 drawn (2026-11-20). Replaces W4 for those steps. |
| W7  | "That one was not correct." on a sample error                           | "You were at number 3. What is the next number?", a pause, then the arrow and "Please start here and continue." | The administrators asked for it (2026-11-20); it follows the NACC sample script. |

W5, W6 and W7 were asked for by the administrators on 2026-11-20. W1–W4 are still pending.

### Sample A

> There are numbers in circles on this page. Please click to draw a line from one
> number to the next, in order. Start at 1 **[arrow on 1]**, then go to 2
> **[arrow from 1 to 2, then the line drawn]**, then go to 3 **[arrow from 2 to 3, then
> the line drawn]** and so on. Work as quickly as you can. Begin here
> **[arrow on Begin (1)]** and end here **[arrow on End (8)]**. Go ahead.

### Part A (timed)

> On this page there are more numbers in circles. Please click to draw a line from
> one circle to the next, in order. Start at 1 **[arrow on Begin]** and end here
> **[arrow on End]**. Work as quickly as you can. **[2-second pause]** ⏳ Begin.

The NACC note applies: the test instructions say "circle," not "number."

### Sample B

> There are numbers and letters in circles on this page. Please click to draw a line,
> alternating in order between the numbers and letters. Start at number 1
> **[arrow on 1]**, then go to the first letter, A **[arrow from 1 to A, then the line
> drawn]**, then go to the next number, 2 **[arrow from A to 2, then the line drawn]**,
> and then the next letter, B **[arrow from 2 to B, then the line drawn]**, and so on.
> Work as quickly as you can. Go ahead.

### Part B (timed)

> On this page, there are more numbers and letters in circles. Please click to draw a
> line from one circle to the next, alternating in order between the numbers and
> letters. Start at 1 **[arrow on Begin]** and end here **[arrow on End]**. Work as
> quickly as you can. **[2-second pause]** ⏳ Begin.

## Errors

An error is a click on a wrong or out-of-order circle (T6). On every error, in the
samples and the timed parts:

1. A line is drawn from the last correct circle to the clicked circle and slashed
   through. It stays on screen for the rest of the test.
2. The voice says **"That one was not correct."**
3. An arrow points to the last correct circle.
4. The voice says **"Please start here and continue."**
5. The arrow disappears at the next correct click.

- The timer keeps running throughout (T7). Clicks still count while the error voice speaks:
  - A correct click stops the voice at once, removes the arrow and draws the line.
  - A wrong click counts as an error and gets its slashed line. The voice carries on
    without restarting.
- No error text on screen (T2).
- **Samples ask where the client was (W7).** Once a circle has been reached, a wrong click on
  a sample gets, instead of steps 2–4: the slashed line, then **"You were at number 3. What is
  the next number?"** (on Sample B, "number" or "letter" for both, e.g. "You were at letter B.
  What is the next number?"), a 2.5-second pause, the arrow on the last correct circle and
  **"Please start here and continue."** This follows the NACC sample script; the app can't
  hear the answer, so it pauses instead. A correct click at any point, the pause included,
  ends it at once. The timed parts keep the standard response, since a question and a pause
  inside the clock would change what they measure.
- **A wrong first click** (before circle 1 is reached) has no line to slash: the standard
  voice steps and the arrow on circle 1 still happen, on the samples too.
- **Clicking the last correct circle again** is ignored (treated as a double-click).
- ⏳ **Clicking the same wrong circle twice in a row** is ignored (treated as a
  double-click). Going back to it after a correct click, or after a different wrong
  circle, is an error again.
- **Clicking a circle already connected earlier** is an error.
- **Clicks outside every circle** do nothing.
- **Clicks after the End circle** are ignored. The part is already over.

## Timing

- **Start:** when the "Begin." clip ends, timed with `performance.now()`.
- **Stop:** the correct click on the End circle (25 in Part A, 13 in Part B).
- **Time limit:** at 150 s (Part A) or 300 s (Part B), clicking stops, the time is
  recorded as the limit and the part is marked timed out (T5). The test moves on.
- **Nothing counts after the limit or a stop.** A click logged after either isn't
  scored, even if the browser's timer fired a moment late.
- ⏳ **If the screen becomes too small during a timed part,** the too-small message
  replaces the page and the timer keeps running. The page comes back when the screen
  is big enough, and the time includes the gap.
- Times are stored in milliseconds. Reporting format is in "Scoring."
- Samples are untimed. No timer or countdown is ever shown (T4).

## Practice rules ⏳

- **No automatic failure.** A sample has no limit on errors or time, and it doesn't
  restart. The client keeps going until the sample is finished (ADR-032).
- **Only the administrator can end a sample early,** from the dashboard (see "Stopped by the administrator").
- **Skip Part A (NACC):** if the client can't complete Sample A, the administrator clicks Skip Part A, any time
  from Sample A until Part A finishes (ADR-055). Before Part A's clock starts, Part A is not given (code 996).
  During the timed Part A, what was done is kept, as a stop with code 996 (shown as "(skipped)"), with its
  sheet. Sample A is not passed (passed, if the skip came once it was finished), and the client goes to the
  wait screen and then Sample B as usual.
- **If the client can't complete Sample B,** the administrator uses Discontinue with Unable to complete: Part B is
  not given (code 996) and the test ends.
- Each sample is scored (time, lines and errors) and its sheet is kept (ADR-056). Its outcome, passed or
  not, still doesn't change how the test runs.

## Alphabet pre-test ⏳

The NACC instructions check the alphabet before Part B: "Please tell me the
alphabet starting with the letter A." The app can't hear, so:

- **The administrator does it on the video call before the client starts the test.**
- If the client doesn't pass (by the NACC rule: 3+ errors, or any error on a second
  try), the administrator ends the test from the dashboard once Part A is done, with
  the stop reason **"Alphabet check not passed (997)."** Part A's result is kept;
  Part B is recorded as not given (997).

## Scoring

Pure functions, tested first (roadmap 3.3–3.5). Raw scores only, no derived scores
such as B minus A (T11).

`scores` holds one entry per timed part:

| Field           | Meaning                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `status`        | `completed`, `timedOut`, `stopped` or `notGiven`                                                 |
| `code`          | `996` or `997` when not given for those reasons, `996` on a part skipped partway, else empty     |
| `timeMs`        | Start ("Begin." ends) to the End-circle click. Time limit if timed out. Elapsed time if stopped. |
| `timeSeconds`   | ⏳ `timeMs` in seconds, to the nearest tenth (e.g. 28.3)                                         |
| `correctLines`  | Correct connections made, 0–24 (NACC score)                                                      |
| `correctClicks` | Correct circle clicks including circle 1, 0–25 (T12)                                             |
| `errors`        | Error clicks (commission errors). Ignored clicks don't count.                                    |

Plus, per sample (ADR-056): `passed` (yes if finished, no if a stop or a skip cut it short,
including during its instructions), and `timeMs`, `timeSeconds`, `correctLines`,
`correctClicks` and `errors`, counted with the same rules as a timed part. A sample has no time
limit: its time runs from when its clicks are allowed to its last correct click, or to the stop
or skip. Samples saved before 2026-11-14 have only `passed`. A sample is empty (null) if the test
ended before reaching it. A `notGiven` part has only `status` and `code`.

## Recording (`rawData`)

- **Click log** for each page, samples too (ADR-056): time (ms from "Begin." on a timed part, or from when
  a sample's clicks were allowed), position on the page,
  which circle (if any), and the outcome: correct, error, or ignored (outside a
  circle, double-click). Clicks during the instructions are blocked and not logged.
- **Stop point (`stop`):** where an administrator's stop found the test: the page, its stage
  and, if a timed part's clock was running, ms from "Begin." to the stop. Empty if the
  test wasn't stopped. The server re-scores a partial result from this.
- **Audio log:** when each clip started and ended.
- **Screen:** screen size, page scale, browser name and version.
- **Focus:** any time the test tab was hidden or lost focus, with times.
- **Screen too small:** any time the too-small message replaced a timed part, with times.
- **Sheets (in the result's `sheets`, not `rawData`):** one SVG per page, as it ended, with errors
  slashed (T13): both samples as well as both timed parts, kept in case the clinic needs them (ADR-055).
  A page cut short by a stop or a skip is kept as it stood. A page never started has no sheet.

## Paused by the administrator (ADR-062)

- During Part A or Part B (from its instructions until it finishes), the administrator can Pause. The voice and clicks stop at
  once and the wait screen shows. That attempt is thrown away: its clicks or answers, clock and sheet. The finished
  sample or practice is kept.
- The administrator's Restart gives the part again from its instructions. Only the last attempt is scored.
- Each restart is listed in raw data (`restarts`: the part and when, on the test's clock).

## Stopped by the administrator

- The voice stops, clicking stops and the current part is marked `stopped` with
  its partial counts and elapsed time.
- If the stop comes during a sample or its instructions, the sample is not passed and
  the timed part after it is `notGiven`.
- If the stop comes in the pause after a page, that page keeps its result and the next
  page counts as not reached.
- The hold before each page (ADR-050) comes after that pause, so a stop there counts the same way:
  the page before keeps its result, and the held page counts as not reached.
- If the stop comes during a timed part's instructions, before the timer starts,
  that part is `notGiven`.
- Parts not yet reached are `notGiven`.
- The test records no code for a stop, because it only learns that it was stopped, not
  why. The server adds 996 or 997 from the stop reason and where the stop found the test (ADR-049, roadmap 9.5).
- The stop reason (Gave up, Interrupted, Alphabet check not passed) is saved.
- The sheet is saved as it stood. The partial result goes through the shared stop hook.

## Who decides what

**The app decides** (change here, no administrator sign-off needed):

- Click rules: inside the circle only, double-clicks ignored, no clicks during the instructions
- Arrow timing, the 1.5 s pause between pages
- Storing milliseconds; the format of the click log
- Page scaling and the too-small-screen message

**The administrators decide** (every ⏳ in this file):

- Wording changes W1–W3, and voice-only instructions
- The sample error response, and having no automatic limit on a sample
- Codes 996/997 and the alphabet check process
- How time is reported

## Questions for the administrators

1. Is "Please click to draw a line" OK instead of "Please take the pencil and draw
   a line"? And OK to drop "Please try not to lift the pencil…"? This is fine.
2. OK to add "Begin." at the end of the real-test instructions? (In the meeting you
   asked for "Go or Begin.") Use begin.
3. In the meeting you said instructions should be written on screen as well as read
   aloud. Trail Making is now voice only, with arrows on the circles and no text. OK?
4. In practice, the paper script asks "What is the next number?" and waits for an
   answer. The app can't hear, so it says "That one was not correct. Please start
   here and continue." instead. OK?
5. Should a practice sample have any automatic limit on mistakes or time? (Working
   answer: no limit, and only you can end it, from the dashboard. Our earlier proposal
   was 3 mistakes or 2 minutes.)
6. Should a practice sample ever start over with the instructions read again? (Working
   answer: no.)
7. If a client can't do a sample, you'd end the test from the dashboard and it stops
   there, with no Part A or B. Earlier you said the test ends after three failed tries.
   The NACC instructions say not to give Test A if the client can't complete the sample
   and clearly doesn't understand the task, and to enter code 996. OK? Answered 2026-11-14 from the
   instructions: Sample B is still given after a failed Sample A, so the app has Skip Part A (ADR-055).
8. Will you do the alphabet check on the video call before the test? If the client
   doesn't pass, you'd end the test after Part A with "Alphabet check not passed."
9. Do you want codes 996 and 997 in the results and the CSV?
10. Report time in whole seconds, like the NACC form, or tenths of a second? (Working
    answer: tenths.)
11. Which norms will you use? They come from paper testing (see below).
12. The paper sample pages have the titles "Sample A" and "Sample B" printed above
    the box. The app leaves them off, because the voice gives the instructions. OK?
13. If a client's screen is too small, the app shows a message instead of the test.
    Our working rule is that circles must be at least 40 pixels across, which most
    laptops meet. OK?
14. Some lines cross other circles on the way to their next circle, and can run
    through the number or letter. Right now the line is drawn on top. It could
    go behind the circle, which keeps the number readable but can make the line
    look connected to that circle. Which do you prefer?
15. If a client clicks the same wrong circle twice in a row, for example with a
    double-click, the app counts one error. Going back to that circle after a
    correct click counts as a new error. OK?
16. If a client clicks back on the circle just before the last correct one (for
    example 1, 2, then 1 again), the app counts an error. Its slashed line lands
    exactly on top of the correct line between those two circles, so a good
    connection looks crossed out. Which do you prefer?
    - A: Draw the slashed line just beside the correct line, so both show. (Our
      suggestion.)
    - B: Don't draw a slashed line in this case. The voice and arrow still happen
      and the error is still counted, but it leaves no mark on the page or the
      saved sheet.
    - C: Leave it as it is now. The voice and arrow show where to continue, but once
      the arrow goes away, a correct line looks like an error, on screen and on
      the saved sheet.
17. If a client's screen becomes too small during a timed part, the app shows the
    too-small message and the timer keeps running, so the time includes the gap. Those
    moments are saved in the raw data, and you could end the test from the dashboard.
    Pausing the timer instead would give the client a break in the middle of a timed
    test. OK to keep it running?
18. An earlier plan recorded the pointer's position about 20 times a second during
    the timed parts. It's left out for now because nothing in the app uses it. Would
    you use it? It can be added back before the first real client.

## Digital vs. paper: what may change

Published Trail Making norms come from pencil and paper. These differences may
make them fit less well:

- **Clicking, not drawing.** Time depends on mouse or trackpad skill, which varies
  widely in older adults. Some will be slower than on paper, some faster.
- **Mouse vs. trackpad** can't be told apart by the browser. Administrators may want
  to note which one the client used.
- **Screen size** changes how big the circles look and how far apart they are.
  Screen size is saved with each result for this reason.
- **Corrections are identical every time.** On paper they depend on the examiner's
  speed. Here, the voice takes at most the length of the two error clips, and a
  correct click stops it sooner.
- **Wording and delivery:** the ⏳ changes, voice-only instructions and an exact
  timer start (instead of a stopwatch) all differ from the paper procedure.
- **What it means:** administrators should judge whether paper norms apply, and may want
  to read scores more cautiously or build their own reference data over time.
