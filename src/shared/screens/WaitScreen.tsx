// The one wait screen, shown at every hold: before each test, and inside a test at each hold before its
// next step (ADR-050, ADR-059). The client and administrator can talk; the administrator's Continue on the
// dashboard goes on. No button: after the first click, the client never needs to act except to take the
// test, and only an administrator ends a test or a sequence (ADR-009).

import ClientScreen from "./ClientScreen";

// Moves keyboard and screen reader users to the message when the screen appears.
const focusOnShow = (element: HTMLElement | null) => element?.focus();

function WaitScreen() {
  return (
    <ClientScreen>
      <h1 ref={focusOnShow} tabIndex={-1} className="text-4xl font-bold outline-none">
        Please wait for the administrator to continue.
      </h1>
    </ClientScreen>
  );
}

export default WaitScreen;
