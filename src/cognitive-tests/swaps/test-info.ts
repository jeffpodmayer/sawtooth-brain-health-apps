// This test's identity. index.ts publishes it, every result stores it (ADR-001),
// and the dashboard lists it by name (roadmap 8.4b).

export const testId = "swaps";
export const testName = "SWAPS";
export const testVersion = "0.2.0";

// The sheets this test saves (SPEC: Recording), labeled and in the order the dashboard shows them (roadmap 8.7).
export const sheetLabels: Record<string, string> = { sheet: "Answer sheet" };

// Stop reasons the dashboard offers for this test, on top of the shared ones (ADR-049). None for now.
export const stopReasons: Record<string, string> = {};

// Notes beside a shared reason in the stop windows, for any code this test records. None.
export const stopReasonHints: Record<string, string> = {};

// Steps an administrator may skip (ADR-055). None.
export const skips: Record<string, { label: string; whileReleased: number[]; toHold: number; explanation: string }> = {};

// The timed parts this test reports while running (ADR-048), labeled as in its score table, so the dashboard
// shows the counter in that part's row.
export const timedParts: Record<string, string> = { test: "Test", recall: "Recall" };

// The steps this test holds before, in order, waiting for the administrator's Continue (ADR-050). The dashboard's
// button shows the next one, e.g. "▶ Test". The hold before Recall awaits the administrators.
export const holds: string[] = ["Introduction", "Test", "Recall"];

// The parts an administrator may pause and give again (ADR-062), by timed-part key: each with the hold before it.
// Offered while that part runs (its hold released, the next not reached). Practice and recall have none.
export const restarts: Record<string, { label: string; hold: number }> = {
  test: { label: "Test", hold: 2 },
};
