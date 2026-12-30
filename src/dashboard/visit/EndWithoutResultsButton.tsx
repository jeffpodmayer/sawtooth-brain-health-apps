// End without results (ADR-061): on a test stuck at "Ending… waiting for the client's screen", because the client's
// screen was closed after the test began. Ends it as not given, keeping the stop's reason, so the visit can close.
// The administrator confirms first, since the client's screen could still come back and save the real result.
// It appears only once the stop has waited a while: an open screen answers within a few seconds, so before then
// the button would only flash up and vanish.

import { useEffect, useState } from "react";
import SkipDialog from "./SkipDialog";
import { buttonClass } from "../styles";
import { supabase } from "../supabase";

// How long a stop waits for the client's screen before the button appears. An open screen answers in about 1–5 s
// (real-time, or the 3 s check, then the save with its sheets).
const waitBeforeOfferingMs = 15000;

type Props = {
  sequenceTestId: string;
  stopRequestedAt: string; // when Discontinue or End session asked the client's screen to stop
  subtitle: string; // "Trail Making · 1234 · Nov 14, 2026"
  onEnded: () => void;
};

function EndWithoutResultsButton({ sequenceTestId, stopRequestedAt, subtitle, onEnded }: Props) {
  const [open, setOpen] = useState(false);
  // Display only, like the dashboard's counter: the browser's clock against the server's stop time.
  const [offered, setOffered] = useState(() => Date.now() - Date.parse(stopRequestedAt) >= waitBeforeOfferingMs);

  useEffect(() => {
    if (offered) return;
    const timer = window.setTimeout(
      () => setOffered(true),
      Math.max(0, waitBeforeOfferingMs - (Date.now() - Date.parse(stopRequestedAt))),
    );
    return () => window.clearTimeout(timer);
  }, [offered, stopRequestedAt]);

  if (!offered) return null;

  async function endWithoutResults(): Promise<string | null> {
    const { error } = await supabase.rpc("end_without_results", { sequence_test_id: sequenceTestId });
    if (error?.code === "P0002") return "This test has already been saved. Reload the page to see where it stands.";
    if (error) return "Couldn't end the test. Check your internet connection and try again.";
    onEnded();
    return null;
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={buttonClass("dangerOutline")}>
        End without results
      </button>
      <SkipDialog
        open={open}
        title="End without results?"
        subtitle={subtitle}
        explanation="Use this only if the client's screen is closed. The test is saved as not given, and anything the client did in it is lost. If the client's screen is still open, wait for it to save instead."
        confirmLabel="End without results"
        busyLabel="Ending…"
        onConfirm={endWithoutResults}
        onClosed={() => setOpen(false)}
      />
    </>
  );
}

export default EndWithoutResultsButton;
