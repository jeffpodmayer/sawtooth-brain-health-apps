// Give again (roadmap 10.12, ADR-063): on a finished test once its visit is closed. The administrator says why;
// the old result is set aside (read-only, not shown), the test is reset, the visit opens again, and the client
// takes the test again on the same link. The reason is saved as the test's note, "Given again: …".
// It's the browser's own modal <dialog>: Esc, ✕ or Cancel backs out, and focus goes back to the button.

import { useEffect, useId, useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import {
  buttonClass,
  dialogBodyClass,
  dialogClass,
  dialogCloseClass,
  dialogHeaderClass,
  textAreaClass,
} from "../styles";
import { supabase } from "../supabase";

type Props = {
  sequenceTestId: string;
  testName: string; // "Trail Making"
  subtitle: string; // "Trail Making · 1234 · Nov 14, 2026"
  onGiven: () => void;
};

function GiveAgainButton({ sequenceTestId, testName, subtitle, onGiven }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const fieldId = useId();
  const hintId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => dialogRef.current?.close();

  function handleClose() {
    setReason("");
    setError(null);
    setOpen(false);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (reason.trim() === "") {
      setError("Say why the test is given again.");
      return;
    }

    setBusy(true);
    setError(null);
    const { error: rpcError } = await supabase.rpc("give_test_again", {
      sequence_test_id: sequenceTestId,
      note: reason.trim(),
    });
    setBusy(false);

    if (rpcError?.code === "P0002") {
      setError("This test can't be given again right now. Reload the page to see where it stands.");
    } else if (rpcError) {
      setError("Couldn't give the test again. Check your internet connection and try again.");
    } else {
      close();
      onGiven();
    }
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={buttonClass("secondary", "small")}>
        Give again
      </button>
      <dialog ref={dialogRef} onClose={handleClose} aria-labelledby={titleId} className={`max-w-xl ${dialogClass}`}>
        {open && (
          <form onSubmit={submit}>
            <div className={dialogHeaderClass}>
              <div>
                <h2 id={titleId} className="text-3xl font-semibold">
                  Give {testName} again?
                </h2>
                <p className="mt-1 text-base text-ink-muted">{subtitle}</p>
              </div>
              <button type="button" onClick={close} aria-label="Close" className={dialogCloseClass}>
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-ink stroke-2">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className={dialogBodyClass}>
              <p className="mt-6">
                The visit opens again and the client takes this test again on the same link. The new result replaces
                this one on the client page, in the CSV and on the sheets. The old result is kept, but not shown.
              </p>
              <label htmlFor={fieldId} className="mt-6 block font-semibold">
                Why is it given again?
              </label>
              <textarea
                id={fieldId}
                aria-describedby={hintId}
                autoFocus
                rows={3}
                value={reason}
                onChange={(event: ChangeEvent<HTMLTextAreaElement>) => setReason(event.target.value)}
                className={`mt-2 ${textAreaClass}`}
              />
              <p id={hintId} className="mt-2 text-base text-ink-muted">
                Saved as a note on this test. Don't include the client's name or other identifying details.
              </p>
              {error && (
                <p role="alert" className="mt-3">
                  {error}
                </p>
              )}

              <div className="mt-6 flex justify-end gap-3">
                <button type="button" onClick={close} className={buttonClass("secondary")}>
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={buttonClass("primary")}>
                  {busy ? "Saving…" : "Give again"}
                </button>
              </div>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

export default GiveAgainButton;
