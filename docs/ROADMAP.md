# Roadmap

The build, broken into small steps. Each step is about one session and teaches
one thing. Tick a box only when its "Check" passes.

**Current step:** 10.6

How to use this file:

- Work top to bottom. Phases build on each other.
- At the start of a session, tell Claude Code the step number.
- If a step turns out bigger than one session, split it here before starting.
- If a decision changes during a step, record it in `docs/DECISIONS.md`.

---

## Phase 1 — Repo and environments

- [x] **1.1 Install the tools**
  - Learn: what Node, npm, git and the Supabase CLI each do
  - Check: `node -v` shows v24; `git --version` works; `npx supabase --version` works

- [x] **1.2 Create the app and put it on GitHub**
  - Learn: what Vite generates (index.html, src/main.tsx, package.json); first commit and push
  - Check: `npm run dev` shows the starter page; the repo is on GitHub (public, see ADR-013)

- [x] **1.3 Add the docs and create the `dev` branch**
  - Learn: what a branch is; why `dev` and `main` are separate
  - Check: CLAUDE.md, docs/ and the test SPEC/script files are committed; both branches are on GitHub

- [x] **1.4 Add Tailwind, the font and the design colors**
  - Learn: Tailwind setup; turning the design system into theme colors and sizes
  - Check: a test page shows Atkinson Hyperlegible, the background #F7F6F2 and a 56px accent button

- [x] **1.5 Add Vitest and a typecheck script**
  - Learn: how a unit test is written and run; what `tsc --noEmit` catches
  - Check: one sample test passes with `npm test`; `npm run typecheck` shows no errors

- [x] **1.6 Create the two Supabase projects**
  - Learn: what a Supabase project contains (database, auth, storage, keys); which key is public and which is secret
  - Check: `development` and `production` both exist; you can open each one's table editor

- [x] **1.7 Connect the app to Supabase with environment variables**
  - Learn: `.env.local`; why anything starting with `VITE_` ends up public in the browser; `.gitignore`
  - Check: the app reads the development project's URL from the env file; `.env.local` is not in git; no secret key anywhere in `src/`

- [x] **1.8 Deploy with Cloudflare Pages**
  - Learn: branch deploys; per-environment variables in Cloudflare
  - Check: a push to `dev` updates the preview address (development settings); `main` deploys, and the production variables are set in Cloudflare
  - Note: `main` first shows the production URL after the end-of-phase merge (after 1.9, ADR-014)

- [x] **1.9 Lock the preview address**
  - Learn: Cloudflare Access; why preview links are public by default
  - Check: opening the preview in a private window asks for a login

## Phase 2 — Database schema and migrations

Every change in this phase is a migration file, applied to `development` first.
Exact columns are decided at the start of each step.

- [x] **2.1 Link the CLI and write the first migration: `practices`**
  - Learn: what a migration is; `supabase link`, `migration new`, `db push`; uuid primary keys
  - Check: the `practices` table exists in development; the migration file is committed

- [x] **2.2 Administrator accounts and practice membership**
  - Learn: Supabase's built-in `auth.users` vs. your own `clinicians` table; foreign keys
  - Check: you can sign in as an administrator in development; your `clinicians` row links you to Sawtooth

- [x] **2.3 Clients and each practice's enabled tests**
  - Learn: a unique rule across two columns (`practice_id` + client code)
  - Check: a duplicate client code in the same practice is rejected; the same code in another practice is allowed

- [x] **2.4 Sequences**
  - Learn: generating link tokens nobody can guess; limiting a status column to set values
  - Check: link tokens are unique across the whole app; an unknown status value is rejected

- [x] **2.5 Tests in a sequence and their results**
  - Learn: `jsonb` for scores and raw data; storing test version, stop reason and screen size
  - Check: a fake completed result and a fake stopped (partial) result both save

- [x] **2.6 Administrator notes**
  - Learn: recording who did what and when (administrator id + timestamp)
  - Check: a note saves with the administrator who wrote it

- [x] **2.7 Row-level security**
  - Learn: how RLS policies work; a helper function that returns the signed-in administrator's practice
  - Check: with a second fake practice, its administrator sees zero Sawtooth rows; a signed-out user sees nothing in any table

- [x] **2.8 Storage for sheets**
  - Learn: Supabase Storage buckets; storage rules by `<practice_id>/` folder
  - Check: an administrator can't read or upload a file in another practice's folder

- [x] **2.9 Seed data for development**
  - Learn: `seed.sql`; resetting a database
  - Check: resetting development fills fake clients and results; nothing in the seed looks like a real person

- [x] **2.10 Apply the migrations to production**
  - Learn: switching the CLI between projects; the release routine
  - Check: `supabase migration list --remote` matches on both projects; production has no seed data

- [ ] **2.11 (Optional) Local Supabase with Docker**
  - Learn: running Supabase on your own computer; testing migrations without touching the cloud
  - Check: `supabase start` runs; migrations and seed apply locally
  - Note: skipped by choice (2026-11-08). Development resets already test migrations from scratch, so Docker isn't needed.

## Phase 3 — Scoring logic with tests

Pure TypeScript only: no React, no Supabase, no clock inside a scoring function.
For each step: write the tests from SPEC.md first, watch them fail, then write
the code. Edge cases come from each test's SPEC.md.

- [x] **3.1 Shared types for tests and results**
  - Learn: TypeScript types and interfaces; the plug-in contract as code
  - Check: `src/shared/` has the test module and result types from CLAUDE.md; `npm run typecheck` passes

- [x] **3.2 A clock you can fake**
  - Learn: wrapping `performance.now()` so tests can pass in fixed times
  - Check: a test runs with a fake clock and gets the same answer every time

- [x] **3.3 Trail Making: the expected order**
  - Learn: keeping test data (orders, labels) separate from logic
  - Check: tests confirm Part A is 1–25 and Part B is 1-A-2-B … 13; samples are 1–8 and 1-A … 4-D

- [x] **3.4 Trail Making: judging each click**
  - Learn: writing tests first from a list of rules; one function, one job
  - Check: tests pass for a correct click, a wrong circle, an out-of-order circle, re-clicking the last correct circle (ignored) and a click after the end

- [x] **3.5 Trail Making: the result from a click log**
  - Learn: turning a list of events into a score; handling "finished", "timed out" and "stopped"
  - Check: tests pass for a full run, a timeout (records the max time: 150 s A, 300 s B) and an administrator stop (partial score kept)
  - Note: write Trail Making's own score type here, in its test folder, then check `partA`, `partB`, `sampleA` and `sampleB` in `seed.sql` against it (decided at 3.1)

- [x] **3.6 SWAPS: the key and Form A grid**
  - Learn: encoding a printed form as data, and testing it against the paper
  - Check: the key has 7 symbols with the right numbers; the grid has 81 items (3 demo, 3 practice, 75 test) matching the brief row by row

- [x] **3.7 SWAPS: the result from an answer log**
  - Learn: counting corrections and errors; deciding which answer counts after a correction
  - Check: tests pass for a full 60 s run, a correction from wrong to right, a correction from right to wrong and an administrator stop (partial score kept)
  - Note: write SWAPS's own score type here, in its test folder, then check `test` and `practice` in `seed.sql` against it (decided at 3.1)

- [x] **3.8 SWAPS: recall score**
  - Learn: a small scoring function from start to finish on your own
  - Check: tests pass for 7/7, 0/7 and a mix; a blank answer is scored as wrong and counted
  - Note: add recall to SWAPS's score type, then check `recall` in `seed.sql` against it (decided at 3.1)

- [x] **3.9 Wording tests for `script.json`**
  - Learn: using tests to guard exact wording; snapshot tests
  - Check: changing one word in either `script.json` makes `npm test` fail until the change is approved

## Phase 4 — Audio pipeline

The voice is a core feature. Build it early and check Safari early.

- [x] **4.1 ElevenLabs account and API key**
  - Learn: keeping a build-time key on your own computer only (no `VITE_` prefix, never in `src/`)
  - Check: the key is in `.env.local` without `VITE_`; `.env.local` is gitignored; the voice ID and service are single settings

- [x] **4.2 Load and check `script.json`**
  - Learn: describing a file's shape with a type and rejecting bad files
  - Check: both tests' `script.json` files load; a line with a missing ID or an unknown type ("spoken"/"action") is rejected

- [x] **4.3 Generate one clip**
  - Learn: calling a text-to-speech API from a Node script; saving an audio file
  - Check: `npm run audio` turns one spoken line into `public/audio/<test-name>/<line-id>.mp3`, and it plays

- [x] **4.4 Only regenerate changed lines**
  - Learn: content hashes and a manifest file
  - Check: a second run makes zero API calls; editing one line regenerates only that clip

- [x] **4.5 Pronunciation hints**
  - Learn: keeping spoken text and displayed text separate
  - Check: a hint changes the audio only; the script's displayed text is unchanged; hinted lines are listed for review

- [x] **4.6 The audio player**
  - Learn: Howler.js preloading; using a clip's end to trigger the next step
  - Check: a demo page plays three clips back to back, each starting when the last one ends

- [x] **4.7 First click and sound check**
  - Learn: why browsers block sound until a click; unlocking audio
  - Check: the "Can you hear this?" screen works in Chrome and Safari after one click

- [x] **4.8 Placeholder voice and missing-clip check**
  - Learn: falling back to the browser's voice in development only; failing a build on purpose
  - Check: in development a missing clip uses the browser voice; a production build fails if any clip is missing

**4.9 Cross-browser timing check:** moved to 7.9 (decided 2026-11-08, not measured yet).

## Phase 5 — Trail Making test

Built as a module in `src/tests/trail-making/`, run from a development-only
page until the sequence runner exists (Phase 7).
Steps 5.7 and 5.8 were built on working answers (ADR-030, ADR-032). The administrators haven't been asked yet (see the SPEC's questions).

- [x] **5.1 Development test page and a fake ResultStore**
  - Learn: an in-memory version of an interface; development-only routes
  - Check: `/dev/test/trail-making` loads in development; the route isn't in the production build
  - Note: write the `ResultStore` interface here, before the fake one (decided at 3.1)

- [x] **5.2 Circle positions from the PDF**
  - Learn: turning a page layout into SVG coordinates
  - Check: all four pages (Sample A, Part A, Sample B, Part B) look like the scans by eye; circles don't overlap and are easy to click

- [x] **5.3 Draw the page, full screen, scaled to fit**
  - Learn: SVG `viewBox`; scaling to screen height; screenfull
  - Check: looks like the paper page; no scrolling; works in all four browsers

- [x] **5.4 Screen-size check**
  - Learn: measuring the screen; recording it with the result
  - Check: a too-small window shows a message (working threshold of 40 px circles, administrators to confirm), and enlarging the window brings the test back

- [x] **5.5 Clicking circles and drawing lines**
  - Learn: pointer events in SVG; the whole drawn circle as the click area, with no extra margin; ignoring double-clicks
  - Check: a full correct run works with a mouse and a trackpad; no hover highlight

- [x] **5.6 Errors: slash, arrow and voice**
  - Learn: connecting the click judge (3.4) to the screen; layering SVG marks
  - Check: a wrong click draws a slashed line that stays on screen; "That one was not correct." plays, then an arrow points to the last correct circle, then "Please start here and continue." plays; a correct click during the voice stops it and removes the arrow; a wrong click during the voice is slashed and counted while the voice carries on; a double-click on a wrong circle counts as one error; no error text on screen

- [x] **5.7 Instructions from `script.json`**
  - Learn: running a script line by line (spoken lines play; action lines trigger arrows)
  - Check: lines play in script order, with no instruction text on any page; arrows appear after the matching words; circles can't be clicked while the instruction voice speaks; the timer starts when "Begin." ends; no replay button

- [x] **5.8 Practice rounds**
  - Learn: a small state machine (instructions → practice → test)
  - Check: a sample has no limit on errors or time and doesn't restart; finishing it moves on; practice clicks aren't scored

- [x] **5.9 Part A to Part B, time limits and `onComplete`**
  - Learn: handing a result to the shared layer through the plug-in contract
  - Check: timeouts stop at 150 s / 300 s; the result matches what the 3.5 scoring tests expect; the screen size is saved with the result
  - Note: remove the temporary "Timer started" console line in `TrailMaking.tsx` (added at 5.7)
  - Note: log clicks only during the `test` stage (added at 5.8), so practice clicks are never scored or saved

- [x] **5.10 Save the sheet and click log**
  - Learn: exporting the drawn SVG with the font embedded
  - Check: the saved SVG opens in a browser and shows errors marked; the full click log is in `rawData`
  - Note: record any time the too-small-screen message replaced a timed part, with times (SPEC: Recording, decided at 5.9)
  - Note: check that a click on empty space during a timed part is logged with `circle: null` (not tried at 5.9)

- [x] **5.11 Being stopped from outside**
  - Learn: how the shared layer asks a test for its partial result
  - Check: a fake stop mid-test returns the partial score and the sheet as it stood
  - Note: use the audio player's stop function (added at 5.6), so a stop silences the voice and the test isn't left waiting for the clip to end (ADR-028, Phase 4 code review)

**5.12 Administrator look:** moved to 10.4 (decided 2026-11-11).

## Phase 6 — SWAPS test

Built as a module in `src/tests/swaps/`, run from `/dev/test/swaps`.
Steps 6.5–6.8 need the administrators' answers on demo text, practice feedback,
the stop wording and the recall instruction (see the brief).

- [x] **6.1 Draw the key and the Form A grid**
  - Learn: drawing the symbols as SVG shapes; laying out a grid from data (3.6)
  - Check: laid over the Form A PDF, the symbols, order and gray practice box match

- [x] **6.2 The 1–7 number pad**
  - Learn: building an accessible button group
  - Check: buttons are 56px+ and easy to hit with a trackpad; the keyboard does nothing during the test

- [x] **6.3 Selecting boxes, auto-advance and corrections**
  - Learn: keeping "which box is selected" in state; rules as small functions
  - Check: the next empty box is selected automatically; no skipping ahead; clicking a filled box lets you change it, then the selector returns to the next empty box

- [x] **6.4 Showing 6 rows and scrolling up slowly**
  - Learn: smooth movement with CSS transforms, without the page jumping
  - Check: rows 1–6 show at the start; the grid moves up slowly at row 5; smooth in Safari; the client can't scroll it

- [x] **6.5 Demo animation**
  - Learn: syncing animation steps with clip endings
  - Check: arrows, highlighted boxes and numbers filling in line up with each spoken demo line; no demo text on screen other than the form's "Demo" and "Practice" labels (ADR-034)

- [x] **6.6 Practice items**
  - Learn: reusing test behavior with feedback added
  - Check: a wrong answer gets the agreed feedback; practice isn't scored; only the administrator can end it
  - Note: move the demo player from `src/dev/DevSwapsDemo.tsx` and the answers and selected-box state from `src/dev/DevSwapsForm.tsx` into the real test component

- [x] **6.7 The 60-second test**
  - Learn: starting a timer from a clip end; stopping on time exactly
  - Check: the timer starts at "Begin!"; input stops at 60 s with no spoken cue (SPEC question 5 is still open with the administrators); results match the 3.7 scoring tests

- [x] **6.8 Recall screen**
  - Learn: a timed screen that always runs its full 60 seconds
  - Check: the 7 symbols appear without numbers, in recall-form order; answers can be changed until time is up; any left empty are scored as wrong; it's always the last screen of the test

- [x] **6.9 Save the sheet and answer log; `onComplete`**
  - Learn: marking errors and corrections clearly in an exported SVG
  - Check: the saved sheet shows errors and corrections; `rawData` has the full answer log; totals only, no per-answer timing in `scores`
  - Note: SWAPS text is regular weight, but Trail Making's sheet embeds only the bold font. The sheet also needs its own styles for `fill-white` and `fill-form-gray` (added at 6.1)
  - Note: remove the two temporary `console.info` lines in `Swaps.tsx` once the scores are in the result

- [x] **6.10 Being stopped from outside**
  - Learn: the same stop pattern as Trail Making (5.11)
  - Check: a fake stop mid-test returns the partial score and the sheet as it stood
  - Note: `Swaps.tsx` doesn't read `stopRequested` yet. Add the stop time to `rawData`, and make test and recall `notGiven` where the SPEC says so (left from 6.9)

**6.11 Administrator look:** moved to 10.4 (decided 2026-11-11).

## Phase 7 — Client link, sequence runner and break screen

Until the dashboard exists (Phase 8), make test sequences in development with SQL
or the seed file.

- [x] **7.1 First Edge Function: check a link**
  - Learn: Edge Functions (Deno); using the secret key safely on the server; CORS
  - Check: a valid token returns the practice name and the tests to run; an unknown, completed or discontinued token is refused; nothing else about the client is returned
  - Note: a reopened link returns only the tests with no result yet, and an interrupted test starts again from its beginning (ADR-036, administrators not yet asked)
  - Note: the blocked-sound freeze after a reload (Phase 4 code review) is avoided by always starting at the welcome screen (ADR-036); built in 7.2 and 7.3

- [x] **7.2 The client's first screen**
  - Learn: the `/t/<link-token>` route; going full screen from a click
  - Check: the practice name shows (from practice settings); one click starts the sound check (4.7) and full screen
  - Note: clip downloads have no time limit or retry, so one stalled clip hangs the sound check forever and one failed clip can't recover without a reload. Decide what the client sees (Phase 4 code review)
  - Note: "Play it again" is disabled while the clip plays, so a keyboard user loses their place. Return focus to it when the clip ends (WCAG 2.2 AA, Phase 4 code review)
  - Note: decide what happens if a client leaves full screen during a test, for example with Esc. The page keeps working at window size, but only another click can bring full screen back (found at 5.3)
  - Note: every load of the link starts here, never inside a test (ADR-036). A refused link gets one message, whatever the reason (ADR-037); decide its wording, with no help phone number

- [x] **7.3 The sequence runner**
  - Learn: a test registry; using the plug-in contract from the outside
  - Check: both tests run back to back on the development test page, with the fake ResultStore
  - Note: run only the tests `check-link` returns, in that order, and never restore a test partway (ADR-036)
  - Note: Trail Making and SWAPS wait for their clips with no time limit, so a stalled download hangs a test, as the sound check did before 7.2. Decide what the client sees (found at 7.2)

- [x] **7.4 Break screen**
  - Learn: a simple in-between screen with no way out for the client
  - Check: a break screen shows between tests; the client clicks to start the next test; no end or skip button
  - Note: the click that starts the next test also returns to full screen with `enterFullScreen`, in case the client left it. Nothing interrupts a test that has left full screen (decided at 7.2)

- [x] **7.5 Edge Function: save a result**
  - Learn: checking a token on the server; re-scoring on the server with the same scoring code
  - Check: a result saves to the right sequence; a result with an edited score is rejected or flagged; a result for someone else's token is refused
  - Note: add a database rule so a saved result can't be overwritten and a closed sequence can't reopen (ADR-008), and require `completed_at` to be on or after `started_at` (Phase 2 code review)
  - Note: add `.ts` to the scoring modules' relative imports so Deno can load them, and reject logs with negative or invalid times (Phase 3 code review)
  - Note: build it like `check-link` (ADR-037). VS Code shows false errors in function files until the Deno extension is set up; decide whether to add it

- [x] **7.6 Upload the sheet**
  - Learn: uploading to Storage through an Edge Function
  - Check: the SVG lands under `<practice_id>/`; the client can't read it back
  - Note: upload each entry in the result's `sheets`, and decide how files are named and how a result finds them (ADR-033)

- [x] **7.7 The real ResultStore**
  - Learn: swapping one implementation of an interface for another
  - Check: tests now save through the Edge Functions with no changes to the test modules
  - Note: decide what the client sees if a save fails. The runner waits for the save before moving on, so a save that fails or hangs would leave the client on the finished test (found at 7.3)
  - Note: save-result answers `409 not_pending` when the test was already saved, so a retry after a lost reply gets 409, not 200. Decide whether the client treats that as saved (found at 7.5)
  - Note: `ClientPage.tsx` uses the fake ResultStore from `src/dev/` until this step. Replace it here (added at 7.3)
  - Note: Trail Making's real sheets (`partA`, `partB`) are first saved here. 7.6 was tried by hand with SWAPS and a small test SVG only (found at 7.6)

- [x] **7.8 End of sequence**
  - Learn: closing a sequence so its link stops working
  - Check: a thank-you screen shows at the end; the sequence is marked complete; reopening the link is refused
  - Note: `check-link` returns an empty test list for an open sequence with nothing left to run. Decide what the client sees then

**7.9 Full run in every browser:** moved to 10.4 (decided 2026-11-11, not measured yet).

## Phase 8 — Administrator dashboard

Everything here reads through row-level security (2.7), so administrators only ever
see their own practice.

- [x] **8.1 Administrator sign-in**
  - Learn: Supabase Auth in React; protecting routes (sign-in method decided at the start of this step)
  - Check: `/dashboard` redirects to sign-in when signed out; sign-out works; a client link never shows the dashboard
  - Note: the production build warns that the script is over 500 KB (587 KB, 205 KB compressed, at the Phases 5–7 release). Load `/dashboard` and the client screens as separate pieces (React Router lazy routes), so a client never downloads dashboard code. Done at 8.9 for the dashboard. At the Phase 8 release the client screens went back into the first download, since a failed second download left the client on a blank page (code review). The build still warns (590 KB)

**8.2 Administrator accounts for all three:** moved to 10.4 (decided 2026-11-11, since development resets delete every login).

- [x] **8.3 Clients list**
  - Learn: reading through RLS from the browser
  - Check: the list shows Sawtooth's clients only; Fake Practice's administrator sees only theirs
  - Note: new client codes are added only in Generate Test Sequence (8.4), so a new client and their first visit take one step (decided 2026-11-11)
  - Note: build with the current code format (2.3). Whether the administrators already have an ID for each client, and what one looks like, is asked at 10.4; loosen the format with a new migration then if needed (decided 2026-11-11)
  - Note: answered 2026-11-14: every client has a four-digit ID, such as 0042. The format is now exactly four digits (ADR-054, migration `four_digit_client_codes`); development's clients were renumbered and `seed.sql` uses 1001 and 1002. Before the migration goes to production, check that production has no client IDs that don't fit

- [x] **8.4a Create a sequence in the database**
  - Learn: a database function that saves several rows as one transaction; using `security definer` safely; calling it with `supabase.rpc`
  - Check: in the SQL Editor, as each fake administrator: a new code creates the client, the sequence and its tests; an existing code reuses the client; a test the practice hasn't enabled, a repeated test, no tests or a badly formed code saves nothing; a signed-out caller is refused
  - Note: new clients are created here, together with their first sequence (8.3), so a failed sequence never leaves a client with no visit (ADR-044)

- [x] **8.4b Generate Test Sequence**
  - Learn: a modal with checkboxes; copying to the clipboard
  - Check: type a client code, tick tests (only the practice's enabled tests appear), get a link with a copy button; the link works in another tab
  - Check: a new code saves with its first sequence; an existing code shows as an existing client (with the date it was added), not an error; a wrong format shows a clear message
  - Note: the code rules from 8.3 are in `src/dashboard/clients/client-code.ts` (capitals as typed, the format check, the hint)

- [x] **8.5 Results list**
  - Learn: grouping, sorting, filtering and searching a list
  - Check: results are grouped under client ID, newest first; filter by date and search by client ID both work
  - Note: only completed and stopped tests are listed, with date (`completed_at`), test and status; scores show in the result detail (8.7). No sort choice, since the administrators can ask for one (decided at 8.5)
  - Note: filters reset when leaving the page. Keep them in the page address if going back from a client (8.6) needs it (decided at 8.5)
  - Note: removed at 8.7. Results show only on each client's page, so the dashboard has a Clients list and client pages only (decided at 8.7)

- [x] **8.6 Per-client view**
  - Learn: nested data (client → sequences → tests)
  - Check: one client's sequences, tests and scores over time show in one place; nothing is overwritten by a later visit
  - Note: the clients list and the client page re-read their data after Generate Test Sequence (found at 8.4b, fixed at 8.6). Another administrator's new sequence shows after a reload
  - Note: each test's scores show as a few lines of raw numbers from its own `summary.ts` (ADR-045)

- [x] **8.7 Result detail and sheet viewer**
  - Learn: showing a stored SVG safely; signed URLs for private files
  - Check: on the client page, each completed or stopped test opens its details: status, stop reason and who stopped it, start and finish times, test version, screen size and the full scores, raw only, with no interpretation; the sheets open
  - Note: show a flag when `browser_scores` is filled: the browser's scores differed from the server's, and `scores` holds the server's (ADR-040)
  - Note: a sheet is SVG sent by the browser and could contain script. Show it only as an `<img>` or as a download, never put it straight into the page (ADR-041)
  - Note: details open in place on the client page, not on a page of their own (ADR-046). The browser-scores flag wasn't seen in the browser, since no development row has one

- [x] **8.8 Notes on each test**
  - Learn: saving with the signed-in administrator's ID
  - Check: a note saves and shows who wrote it and when; clients never see notes
  - Note: notes show in a test's details, oldest first, like a text conversation (changed at 8.9). Administrators add notes and edit or delete their own, and Delete asks first (ADR-025). Only completed or stopped tests have notes for now; notes on tests that weren't given can come with 9.1 (decided at 8.8)
  - Note: migration `restrict_sequence_test_notes_grants` narrows what the browser can write: adding sets only the practice, test, text and author, and editing changes only the text (ADR-027). It goes to production with `create_sequence` at the Phase 8 release

- [x] **8.9 Dashboard redesign**
  - Check: Clients list and client page match Jeff's designs; notes, sheets, Copy link and New sequence work
  - Note: redesigned from Jeff's mock-ups (ADR-047). The formal accessibility pass was dropped; the dashboard keeps the basics
  - Note: the client page reads each visit's link token (Copy link) and `raw_data->browser`, both through RLS
  - Note: show the redesign to the administrators at 10.4

## Phase 9 — Stop and Continue with real-time

Reshaped at the start of 9.1 (ADR-048): a test holds after each sample or practice until the administrator
clicks Continue, and the controls sit on the client page, on the running test's row.

Released 2026-11-13: migrations through `lock_tests_when_ending_sequence` and the Edge Functions check-link, check-status, report-progress and save-result are on production, and `main` matches `dev`.

Phase 9 code review (at the release, 2026-11-13):

- Fixed: a stop landing during a save no longer makes the save fail (save-result matches the stop state and
  saves as stopped); "not begun" is refused once the first hold was released; after End session, a timed
  part's end still reaches report-progress, so the counter stops; a failing report is given up once the
  next test's reports wait behind it; migration `lock_tests_when_ending_sequence` makes End session lock
  the tests before the visit, the same order as a save, so the two can't deadlock
- Known gap, shipped knowingly, fixed 2026-11-14: after a reload mid-test, ADR-036 restarts the test, but the
  server still counted the holds released before, so the restarted test skipped them. check-link now resets
  the running test's holds when the link is opened again (ADR-053, migration `allow_hold_reset`); goes to
  production at the Phase 10 release
- Left for later: check-status is polled every 3 s even while real-time works (decided at 9.4), and each
  test opens its own real-time connection; the dashboard's client page re-reads more often than it needs
  to; the token check and refusal are copied across the Edge Functions, and the fetch call across
  `src/client/`; the first hold is handled by both `SequenceRunner` and each test

- [x] **9.1 Stop and Continue controls on the dashboard**
  - Learn: recording an action with who did it and why; one database function per action (ADR-044)
  - Check: the running test's row (the first `pending` test in an open visit) shows End current test, and Continue while it's holding (hold set by hand in development); the open visit's row shows End whole sequence, next to Copy link; both ends require a reason (Gave up / Interrupted); each action saves with the administrator's ID
  - Note: built as ADR-048 and ADR-049: migrations `add_stop_requests_and_holds`, `add_clinician_stop_and_continue` and `add_timed_part`; End test and Continue on the running test's row, End session on the open visit's row, a reason picker for both; a red In progress dot (yellow while waiting for Continue) and a counter in the running part's row. Holds, the dot and the counter were tried with values set by hand in development
  - Note: the reasons are Gave up, Interrupted and Unable to complete, plus each test's own (`stopReasons`; Trail Making adds Alphabet check not passed)
  - Note: a stop with no client tab to answer stays "Ending… waiting for the client's screen" (ADR-049). TEST-RPC in development has such rows
  - Note: `seed.sql`'s first visit (Trail Making completed, SWAPS stopped, visit completed) matches End test on the last test, so it stays as it is

- [x] **9.2 The client page updates live**
  - Learn: Supabase real-time for signed-in administrators, through RLS
  - Check: when a client reaches a hold or finishes a test, the client page shows it within a second or two without a reload; the running test shows the dot and, during a timed part, the counter; another practice's changes never arrive
  - Note: built with Postgres Changes (migration `add_realtime_for_visits`): the client page listens to this client's visits and their tests, re-reads on any change, and re-reads when the connection comes back. A script confirmed the other practice's administrator and a browser that isn't signed in receive no events
  - Note: also added: status pills (red In progress, yellow Waiting for you) and Continue labeled with the next step from each test's `holds` (ADR-050)
  - Note: consider a `seed.sql` visit that's begun, holding and in a timed part, so the live states show after a reset without SQL by hand

- [x] **9.3 Stop and Continue reach the client's tab**
  - Learn: Supabase real-time channels; letting a client listen without letting it read tables (approach decided at the start of this step)
  - Check: the client's tab reports test began, timed part started and ended, and each hold (through an Edge Function, checked by link token); a stop or Continue reaches the tab within a second or two; the client can't hear any other sequence's messages
  - Note: built as ADR-051: migration `add_visit_pings` sends an empty "check now" on the visit's own Broadcast channel (named from a hash of the link token) when a stop is requested, Continue is clicked or the visit closes; the tab then asks the Edge Function `check-status`, which 9.4 polls too. The Edge Function `report-progress` records began, holds and timed parts. `src/client/listen-for-checks.ts` uses `@supabase/realtime-js` alone, the one ESLint exception (ADR-051 narrows ADR-043)
  - Note: tried with the development page `/dev/progress/<token>?test=<test-id>` beside the dashboard: each report showed on the dashboard, and Continue and End test reached the page within a second or two. A listener on another visit's channel heard nothing
  - Note: `reportProgress` answers saved or not saved. 9.5 decides how a hold report is retried, since Continue can't appear until the hold is recorded
  - Note: production still needs migration `add_visit_pings` and Edge Functions `check-status` and `report-progress` at the Phase 9 release

- [x] **9.4 Status-check fallback**
  - Learn: polling an Edge Function every few seconds; stopping the polling cleanly
  - Check: with real-time blocked, a stop or Continue still arrives within the polling interval
  - Note: `src/client/watch-test.ts` asks `check-status` at the start, on each "check now" ping, and 3 seconds after each answer, always (real-time can fail without saying so). One check at a time; stopping cancels the timer and the listener and drops a late answer; a refused answer stops it too. Unit tests with fake timers
  - Note: tried on the development page with `*realtime*` blocked in Chrome's DevTools: Continue and End test arrived within 3 seconds. The other browsers are checked at 10.4

- [x] **9.5 What the client sees: holds and stops**
  - Learn: connecting the hold and the stop to each test (5.11, 6.10); adding a prop to the plug-in contract
  - Check: each test holds after its samples or practice until Continue, with the finished sample left on screen and nothing timed; a stop saves the partial result and sheet with its reason; "end current test" goes to the break screen; "end whole sequence" goes to the end screen and closes the link
  - Note: the hold prop's shape, and the timed-part prop, are settled here (ADR-048). Holds and their labels follow ADR-050, including a hold at each test's start. The development test pages need a way past a hold without the dashboard
  - Note: remove `breakLocked` (`SequenceRunner`, `BreakScreen`) and the break screen's button: the next test's first hold starts it (ADR-050)
  - Note: consider alerting the dashboard when a client's screen is too small, in case the client can't explain the problem on the call. ADR-048 allows only which test is running and whether it's holding, so this would need another decision (raised at 5.4)
  - Note: check that audio resumes after a long hold without a client click, in every browser, Safari especially (ADR-050)
  - Note: save-result refuses a result with a stop point (`stopped_not_supported_yet`). Extend it to save a stopped test's partial result with its reason and administrator (ADR-040)
  - Note: from the Phases 5–7 code review, while save-result and the close trigger are open here: (a) two saves finishing the last two tests at once can leave the sequence `open`, since neither sees the other's change (lock the sequence row in the trigger); (b) two tabs saving the same test can overwrite the saved test's sheets, since the pending check runs before the upload; (c) save-result doesn't require a finished test's sheets (Trail Making's partA and partB, SWAPS's sheet), only rejects unknown names
  - Note: add Trail Making's codes in save-result, after the browser-versus-server check (ADR-049): 996 on the next timed part for Unable to complete during a sample, its instructions or the hold after it; 997 on Part B for Alphabet check not passed. A pure function in Trail Making's `scoring/`, tests first. Awaits the administrators with ADR-032
  - Note: done 2026-11-14: `stop-codes.ts` (unit tested), used by save-result for a stopped Trail Making result. The Discontinue window shows "Alphabet check not passed (997)" and "Unable to complete (996 during a sample)"; End session offers only the shared reasons
  - Note: a failed save offers Try again with the same result, and a 409 counts as saved (decided at 7.7). But a 400 or 404 fails on every retry, so the client stays on Try again. "End whole sequence" closes the link, and save-result only accepts an open sequence, so the stopped test's partial result must be saved before the sequence closes, or save-result must accept it (found at 7.7)
  - Note: built. Tests take `holdsReleased`, `onHoldReached`, `onTimedPartStarted` and `onTimedPartEnded`, and wait before step n until `holdsReleased` reaches n. Trail Making has a "waiting" phase before each page, showing the finished page as it stood; a stop there scores the held page as not reached, like the pause (SPEC). SWAPS holds before the introduction, the test and recall
  - Note: built. `SequenceRunner` shows each test only once its first hold is released: before that, "Hang tight! Your administrator will initiate the next step." before the first test, and the break screen (no button) before the others. A stop before that Continue is saved as not begun (`not_given`, keeping the reason). The tab reports "began" on arriving at a test, so the dashboard shows Waiting for you at the first hold too
  - Note: built. `ResultStore` also carries `saveNotBegun`, `reportProgress` and `watchTest`, so shared code still never knows about Edge Functions. Reports go through `src/client/progress-queue.ts`: one at a time, in order, a failed one retried every 2 seconds, a refused one dropped. `reportProgress` now answers saved, refused or failed
  - Note: built. save-result saves a stopped result as `stopped`, a full result after a stop request as `stopped`, and "not begun" as `not_given`; after End whole sequence it still takes the running test's answer. Its reply says whether the visit is still open, which sends the client to the next test or the end screen. Code review: (a) migration `lock_sequence_when_closing` locks the visit's row in the close trigger; (b) each save try uploads its sheets to its own folder, `<practice_id>/<sequence_test_id>/<try>/`, and removes them if its save doesn't land; (c) a finished test must hand over every sheet
  - Note: after Jeff's live run: a hold right after a timed part shows the break screen instead of the finished part (Trail Making before Sample B, SWAPS before Recall). Holds after a sample or practice keep the finished page on screen (ADR-048)
  - Note: from the live run, on the client page: a test's header no longer names who stopped it ("Stopped · Gave up"); `stopped_by` is still saved. Score cells don't wrap, so "Stopped at 20.6 s" stays on one line
  - Note: checked in Jeff's live run beside the dashboard: holds and Continue; End current test saved the partial result and sheet with its reason, then the break screen; End whole sequence went to the end screen and closed the link; audio came back after a long hold without a click (Chrome; the other browsers at 10.4)
  - Note: development pages: on `/dev/test/<id>` and `/dev/sequence`, C is Continue and S is End test; E on `/dev/sequence` is End whole sequence
  - Note: the migration and save-result are on development. Production needs `lock_sequence_when_closing` and the new save-result at the Phase 9 release
  - Note: not done here: Trail Making's 996/997 codes (await the administrators), the too-small-screen alert (needs a decision). No automated tests for `SequenceRunner` (no component-testing library); checked by hand

## Phase 10 — CSV, sheets and the administrators' round

- [x] **10.1 CSV export**
  - Learn: Papa Parse; protecting spreadsheets from formula injection
  - Check: the download has the clients the search shows, one row per part, grouped by client ID; a value starting with `=` opens as text in Excel
  - Note: the check was written for the Results list, removed at 8.7. Decide where the export lives first: one download of every result on the Clients list, or one per client page (decided at 8.7)
  - Note: built as ADR-052: Export CSV in a ⋯ menu to the right of New sequence on the Clients list, following the search. One row per part (Client ID, Visit date, Test, Part, Status, then each test's measures), from each test's `csvMeasures` and `csvRows`. Only completed and stopped tests. No notes, administrator names, browser, version or times
  - Note: formula protection uses our own pattern, since Papa Parse's built-in one misses a cell with a line break. A client ID can't start with `=` (2.3), so this is checked by unit test, not by hand

- [x] **10.2 Sheet download**
  - Learn: turning an SVG into a PDF in the browser; drawing untrusted SVG safely through an image
  - Check: a downloaded sheet is a one-page PDF headed with the client ID, test, sheet and date, and its scores as on the client page; it opens on another computer, looks the same and prints cleanly on one page
  - Note: changed from SVG to PDF (ADR-052): drawn as an image at 300 dpi on a Letter page, with jsPDF, which loads only on download. View still shows the SVG
  - Note: checked by Jeff in Chrome (2026-11-13). Safari, Firefox and Edge at 10.4

- [x] **10.3 Check what leaves the app**
  - Learn: reviewing exports for privacy
  - Check: the CSV and sheets contain client codes only, with no names or details beyond what the brief allows
  - Note: reviewed 2026-11-13. CSV: client ID, visit date, test, part, status and raw scores only. PDF: the heading (client ID, test, sheet, date), the raw score lines from the client page, the sheet drawing (the test's own labels and the client's answers) and hidden properties holding only that title, "jsPDF 4.2.1" and when it was made. File names: client ID, test, sheet and date. Both are read through RLS and the storage rules, so only the administrator's own practice
  - Note: downloaded files are outside RLS on the administrator's computer. Mention it to the administrators at 10.4 (ADR-052)

- [ ] **10.4 Full run in every browser, and the administrators' round**
  - Learn: an end-to-end manual test plan; measuring a timing gap across browsers; running a feedback round
  - Check: a full sequence (sound check → Trail Making → break → SWAPS → end) works in Chrome, Edge, Safari and Firefox, and results are in the development database; in each browser, the gap between a clip ending and the next step is measured and written down; each administrator has tried both tests and the dashboard in at least one browser; their feedback and answers are in the running list
  - Note: brings together 5.12, 6.11 and 7.9 (moved here 2026-11-11), so the administrators see everything in one round. 7.9 had already moved from 4.9
  - Note: also in each browser (from 9.6, moved here 2026-11-13): holds, Continue and stops work by real-time and, with WebSockets blocked in the browser's dev tools, by polling; audio resumes after a long hold without a click, Safari especially (ADR-050)
  - Note: timed parts start when a clip ends, and Howler's "end" is a timer set to the clip's length, not a report that the sound finished. A gap of tens of milliseconds is harmless; half a second or more, or one browser differing from the others, needs fixing. Choose the method here: a screen recording, or having a development page measure it. Edge and Firefox need installing on Jeff's Mac
  - Note: Howler switches the browser's audio off after 30 seconds of silence, so listen for a clipped first word on any clip that follows a long quiet stretch, such as the first clip after a timed part (found at 7.3)
  - Note: ask the administrators whether the running test's controls scroll out of view during a session; if so, consider a slim sticky session bar (status, Continue, Discontinue). A sticky top bar was tried and dropped on 2026-11-14: it took space without helping
  - Note: also in each browser (added 2026-11-14): Trail Making's Skip Part A during Sample A, at the wait after it and during the timed Part A, then Sample B and Part B to the end (ADR-055); Discontinue with Unable to complete during Sample B (Part B 996)
  - Note: in each browser, also try a failed save (DevTools offline before a test ends, then Try again), and open both tests' sheets. The 409 path (two tabs finishing the same test on one link) wasn't tried by hand at 7.7. The SWAPS sheet hasn't been opened in Safari or Firefox yet
  - Note: in each browser, check that sheets show in a test's details on the client page, and that "Open image in new tab" downloads the file instead of opening it (8.7, ADR-046). Only Chrome was tried at 8.7
  - Note: in each browser, download both tests' sheets as PDF and check the font and drawing look right (Safari especially, ADR-052), and run Export CSV
  - Note: first add each administrator's email to the preview's Cloudflare Access policy (only Jeff's is on it, see 1.9)
  - Note: first create each administrator's development login (moved from 8.2). Authentication → Users → Add user → Create new user, with a password of 12+ characters and "Auto confirm user" ticked (invites don't work, since Supabase's built-in email only reaches the Supabase team). Then add their `clinicians` row for Sawtooth in the SQL Editor. Real emails never go in `seed.sql`, and a reset deletes these logins, so do this after the last reset before the round
  - Note: `seed.sql` simplified for the round and development reset (2026-11-15): clients 1001 and 1002 with two visits each (finished; time limit and discontinued; Part A skipped 996 and a recall blank; open with both tests waiting, link `/t/` + 64 a's). The 7.1 link-testing visits were removed. Each seeded result has its sheets: SVGs in `supabase/seed-sheets/`, drawn once with the tests' own `buildSheet` to match the seeded scores, uploaded with `supabase seed buckets` (declared in `config.toml`). If a sheet's drawing changes, the seed sheets stay as drawn until regenerated. The production release waits until after this round
  - Note: questions waiting on the administrators: whether they already have an ID for each client, and what one looks like (8.3); ADR-030, ADR-032, ADR-036 and ADR-038; SWAPS SW1, SW2, the timed recall, leaving out the row highlights (SPEC question 8), ending with no spoken cue (SPEC question 5) and the administrator-paced pause before recall (ADR-050); and the client wording for the welcome, the refused link, "Something went wrong", the first test's wait screen ("Hang tight!"), the break screen, "Saving…" and the end screen

Steps 10.5–10.12 come from the administrators' feedback (2026-11-20, answers 2026-12-07). Claude makes each change; Jeff checks that it works as needed before the next one.

- [x] **10.5 One wait screen, and "administrator" everywhere**
  - Check: every hold and every wait between tests shows "Please wait for the administrator to continue." with no sample left on screen (except SWAPS's finished practice, which stays until Continue) and no "Take a break" or "Hang tight!"; no client screen, dashboard text or doc says "clinician" (code names and the `clinicians` table stay)
  - Note: reverses part of ADR-048 (finished sample stays on screen); new ADR
  - Note: built as ADR-059. `BreakScreen` removed; `WaitScreen` shows before every test, at every Trail Making hold and before SWAPS's Recall; SWAPS keeps its finished practice on screen before the Test (changed back during 10.6). Renamed in prose by script; migrations, `seed.sql` and generated types keep "clinician" (they're database history and names)

- [x] **10.6 SWAPS wording**
  - Check: a wrong practice answer says "That's incorrect." first; practice tells the client to click the numbers at the bottom of the screen; "Good." plays at the end of practice, before the hold; "Begin!" is "Begin." (no exclamation marks anywhere); new lines are recorded adaptations; SWAPS version 0.2.0
  - Note: physical keyboard entry was declined by the administrators (2026-12-07)
  - Note: built. New lines `pf-00` "That's incorrect." (SW1), `pr-01a` (SW3), `pd-01` "Good." in a new `practiceDone` section (SW5, was `te-01`), `te-12` "Begin." (SW4). SW1 marked approved; SW2 still pending. New clips wait for 10.10; until then the new lines, and the reworded ones whose old clips were deleted (`te-12`, `pr-02`, `de-06`, `de-13`, `de-20`), use the browser voice in development
  - Note: after Jeff's check (2026-12-30): the demo's "so I would put it here like this." became "so I would click that number on the keypad below, like this." with an arrow on that key (SW6), and SW3 became "Please click the numbers on the keypad below to fill them in." with an arrow on the keypad. The pointer becomes a hand over anything that can be pressed, in both tests
  - Note: second check (2026-12-30): each demo item is one sentence, "…goes with this symbol, so I would click the corresponding number on the keypad below, like this.", then the arrow on that key, a 1 s pause and the fill. "Stop here." became "Please stop after this one." (SW7)

- [x] **10.7 Trail Making: "Go ahead.", a pause before "Begin." and a drawn demonstration**
  - Check: each sample ends with "Go ahead."; Part A and Part B pause before "Begin."; on the samples, "go to 2" draws the line from 1 to 2 (and so on), with an arrow, and the lines clear when the client may start; reduced motion shows the lines without animation; Trail Making version 0.2.0
  - Note: built. Long arrows from circle to circle (`arrowBetween`, tested in `marks.test.ts`), then the line draws itself (`demoLine`), on both samples; demonstration lines clear when clicks turn on, so scoring and sheets are unchanged. "Go ahead." is `sa-14a`/`sb-12a` (W5); the 2 s pauses are `pa-07a`/`pb-07a`. New clips wait for 10.10
  - Note: review found an older bug, fixed here: Skip Part A after circle 5 or later was connected carried those lines onto Sample B, whose layout has no circle 5, so the test failed to draw at Continue. Each new page now starts blank before it's drawn

- [x] **10.8 Trail Making: sample error cue**
  - Check: a wrong click on a sample says "You were at number X. What is the next number?" (or letter), pauses, then "Please start here and continue."; a correct click during the cue stops it; the timed parts are unchanged
  - Note: built with the administrators' wording, which matches the NACC sample script quoted in the SPEC (W7). 14 cue lines (`sae-1`…`sae-7`, `sbe-1`…`sbe-4`), a 2.5 s pause and `se-05` "Please start here and continue."; a wrong first click keeps the standard response. Each error response has a run number, so a correct click, stop or skip during the pause ends it. New clips wait for 10.10

- [x] **10.9 SWAPS recall: a Finished button and no time limit**
  - Check: recall says when to click Finished; Finished works once every symbol is filled; there is no 60-second cutoff in scoring or on the server; save-result is redeployed; each box selection is recorded in rawData
  - Note: needs a narrow CLAUDE.md exception (a client may finish an untimed task, never end or skip a test) and an ADR. The selection log is for the "answers shifted" report; live replays were declined
  - Note: built as ADR-060 (SW8). Finished sits right of the keypad, turns on once all 7 are answered, with an arrow on it during `rc-03a`. No limit in `score-recall.ts`; `recallFinishedMs` and `boxPresses` in rawData. save-result to be redeployed to development

- [x] **10.10 Clips for the new and reworded lines**
  - Check: every clip is present and up to date in the placeholder voice; Jeff has listened to the new ones; `npm run build` passes its clip check
  - Note: decided 2026-12-30: keep Bella (ADR-031) and make only the 26 new and reworded clips (about 1,000 characters), the day before the default-voice expiry. Saved clips keep working after it. If wording changes after 2026-12-31, choose another placeholder voice then and remake all 78. The final voice still replaces every clip at 12.3
  - Note: out-of-date clips are deleted when their wording changes, so development plays the browser voice with the new wording instead of the old recording (a changed line otherwise keeps its old clip). Listen especially to `pr-02` "Please stop after this one." (was "Stop here.", which sounded abrasive, SW7)
  - Note: the default ElevenLabs voices expired 2026-12-31 (ADR-029). The preview can't deploy between 10.6 and this step, since the build checks every clip exists

- [x] **10.11 Pause and Restart a real part**
  - Check: during Part A, Part B or the SWAPS Test, Pause stops the clock, audio and clicks at once and shows the wait screen; Restart starts that part again from its instructions, keeping the finished sample; the thrown-away attempt never reaches the result; not offered on samples
  - Note: needs a migration and Edge Function changes. Until this ships, a reload restarts the running test (ADR-053)
  - Note: built as ADR-062 with migration `add_pause_and_restart` (`pause_test`, `paused_at`, `restart_count`, the lock's new drop, Continue clears the pause). Each test declares `restarts`; the runner re-sends a hold the server's count has dropped below. check-link also clears `paused_at`

- [x] **10.12 Give a finished test again**
  - Check: on a completed or stopped test, Give again (with a required note) lets the client redo it on the same link; only the new result shows on the client page, in the CSV and on the sheets
  - Note: reverses part of ADR-008 and ADR-040; new ADR. Keep the replaced result in a read-only table until the 12.1 legal review says whether it may be deleted
  - Note: built as ADR-063 with migration `add_give_again` (`replaced_results`, `give_test_again`, the locks' exception). Only in a closed visit, one test at a time; the reason becomes a "Given again: …" note. The replaced results aren't shown on the dashboard yet

- [x] **10.13 End without results**
  - Check: close the client's tab during a test, then Discontinue: the row shows "Ending… waiting for the client's screen" with End without results; confirming saves it as not given with the reason, and the visit closes; the same after End session
  - Note: found by Jeff (2026-12-30), built as ADR-061 with migration `end_without_results` (development only until the release)

## Phase 11 — Custom domain

- [ ] **11.1 Choose the subdomain and get DNS access**
  - Learn: what a subdomain and a CNAME record are
  - Check: the administrators have picked the name (e.g. `tests.` or `assessments.`); you or they can edit Squarespace DNS

- [ ] **11.2 Connect the subdomain to Cloudflare Pages**
  - Learn: adding a custom domain; how HTTPS certificates get issued
  - Check: the subdomain loads the production app over HTTPS; the development preview is unchanged

- [ ] **11.3 Update production settings for the new address**
  - Learn: auth redirect URLs and allowed origins
  - Check: administrator sign-in, client links and Edge Functions all work on the subdomain; links generated in production use the subdomain

## Phase 12 — Launch checklist

Nothing real goes into production until every box here is ticked.

- [ ] **12.1 Legal and privacy review with a lawyer**
  - Learn: what HIPAA, Washington's My Health My Data Act and Idaho law ask of an app like this
  - Check: written answers on whether a business associate agreement (BAA) is needed with Supabase and other vendors, what clients must be told or agree to, and how long data is kept
  - Note: ask whether a second sign-in step (an authenticator app code) is expected for administrators (ADR-043)

- [ ] **12.2 Permissions on file**
  - Learn: keeping license records with the project
  - Check: written SWAPS permission; NACC terms for the Trail Making form; ElevenLabs voice usage terms and commercial license, all saved

- [ ] **12.3 Final audio**
  - Learn: the one-month paid plan and a final, full generation
  - Check: every clip regenerated with the commercial license; an administrator has listened to every clip; clips committed
  - Note: `sb-05` had an "ay" hint removed at 4.5, because Adam read the plain "A" correctly and the hint made it worse. Listen to the "A" on the final voice and add a hint only if it's needed (ADR-029).

- [ ] **12.4 Production database on Pro, with backups**
  - Learn: Supabase backups and restoring from one
  - Check: production is on Pro; daily backups are on; you've practiced a restore (on development)

- [ ] **12.5 Security review**
  - Learn: Supabase's security advisor; reviewing keys and auth settings
  - Check: the advisor shows no warnings; RLS is on for every table; no secret key in `src/` or the built app; production Edge Function secrets are set; sign-in settings are final
  - Note: set up a real email service for password resets, since Supabase's built-in email is limited to a few an hour; decide on a second sign-in step after 12.1 (ADR-043)
  - Note: from the Phase 8 code review: (a) the client page assumes every saved `scores` has its test's current shape, so one older result would blank the whole page. Before any test's score shape changes, check the shape or catch the error for each test; (b) the Clients list reads at most 1,000 clients (`max_rows`), so search would miss any beyond that

- [ ] **12.6 Set up the real practice in production**
  - Learn: adding real (non-seed) setup data safely
  - Check: the Sawtooth practice record, its enabled tests and the three administrator accounts exist in production

- [ ] **12.7 Production dry run**
  - Learn: testing in production without leaving fake data behind
  - Check: a pretend client completes a full sequence on the subdomain; the result and sheet appear; the test data is removed or clearly marked

- [ ] **12.8 Release**
  - Learn: tagging a version
  - Check: the release routine is followed (dev → migrations → merge to main); `v1.0` is tagged; DECISIONS.md is up to date

- [ ] **12.9 First real client, with Jeff on hand**
  - Learn: watching a real session for problems
  - Check: the first sequence completes; any issues are added to the roadmap; Sentry is reconsidered for unwatched sessions
