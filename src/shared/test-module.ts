// The plug-in contract (ADR-001): what every test exports and what it hands back.
// Shared code uses only these types, so it never knows how a test is scored.

import type { ComponentType } from "react";

export type TestResult = {
  testId: string;
  testVersion: string;
  sequenceId: string;

  // Calendar times as ISO 8601 text in UTC, e.g. "2026-11-08T18:30:00.000Z".
  // They say when the test happened. Anything measured uses performance.now().
  startedAt: string;
  completedAt: string;

  // Each test decides what goes inside these. Stored as jsonb.
  // Write a test's own shapes with `type`: an `interface` won't fit here.
  scores: Record<string, unknown>;
  rawData: Record<string, unknown>;

  // Finished sheets as SVG text, by name. Each one is saved as its own file (ADR-033).
  sheets: Record<string, string>;
};

// A finished test's scores as a table on the dashboard's client page (ADR-047). Raw numbers only.
export type ScoreTable = {
  columns: string[]; // "Time", "Lines", "Errors"
  rows: ScoreRow[];
};

// One row of a score table.
export type ScoreRow = {
  label: string; // "Part A", "Test", "Recall"
  cells: string[]; // the row's values for the first columns, in order (none for a part not given)
  note: string | null; // shown grey across the columns after the cells: "1 blank", "Not given (code 996)"
  sheet: string | null; // the name of this row's sheet (a key of the test's sheetLabels), if it has one
  timedPart?: string; // in the table shown while the test runs: this row's timed part key, for the live counter
};

// A test's samples or practice: not scored, and not shown on the dashboard for now (ADR-047).
export type PracticeRow = { label: string; parts: string[] };

// One part's row in the CSV export (roadmap 10.1): raw values only, keyed by the test's csvMeasures.
// A value the part doesn't have is null (a blank cell).
export type CsvRow = { part: string; status: string; values: Record<string, number | null> };

export type TestProps = {
  sequenceId: string;

  // Turns true when an administrator stops the test. The test then stops its voice
  // and clicks, and calls onComplete with its partial result.
  stopRequested: boolean;

  // How many of the test's holds the administrator has released with Continue (ADR-049, ADR-050).
  // Starts at 0. The test waits before step n until this reaches n. It drops by one when the administrator
  // pauses a part the test declared in its restarts (ADR-062): the test then throws away that part's attempt,
  // goes back to the hold before it, reports that hold again and gives the part again once it's released.
  holdsReleased: number;

  // The key of a step the administrator skipped (ADR-055), one the test declared in its skips, or null.
  // The shared layer passes it along without reading it. A test with no skips ignores it.
  skipRequested: string | null;

  // Called when the test reaches hold n (1 for the first). Until it's released, the test shows the wait screen
  // or its finished step, as it chooses (ADR-059).
  // Must keep the same identity between renders.
  onHoldReached: (hold: number) => void;

  // Called when a timed part starts and when it ends, with the part's key (e.g. "partA").
  // The shared layer passes the key along without reading it. Both must keep the same identity between renders.
  onTimedPartStarted: (part: string) => void;
  onTimedPartEnded: (part: string) => void;

  // Called when a section finishes, with every finished section's scores so far, in the test's own shape, for
  // the dashboard's live table (ADR-058). Display only: the saved result is re-checked on the server.
  // The shared layer passes them along without reading them. Must keep the same identity between renders.
  onSectionScored: (scores: Record<string, unknown>) => void;

  // Called once, whether the test finished, timed out or was stopped.
  onComplete: (result: TestResult) => void;

  // Called if the test's clips can't be downloaded, before anything has been timed.
  // The shared layer then offers "Try again", which starts the test from its beginning.
  // Must keep the same identity between renders, because a test's effects depend on it.
  onLoadFailed: () => void;
};

export type TestModule = {
  id: string;
  name: string;
  version: string;
  Component: ComponentType<TestProps>;
};
