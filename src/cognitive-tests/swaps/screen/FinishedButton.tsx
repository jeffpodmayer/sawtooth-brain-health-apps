// The recall screen's Finished button (SW8). Recall has no time limit; this is how the client says they're done.
// It turns on once every symbol has an answer. A press counts on pointer down, like the number pad.

import type { PointerEvent } from "react";
import DownArrow from "./DownArrow";

type FinishedButtonProps = {
  label: string;
  disabled: boolean;
  arrowOn: boolean;
  onFinish: () => void;
};

function FinishedButton({ label, disabled, arrowOn, onFinish }: FinishedButtonProps) {
  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    // On a Mac, Ctrl + click is a right-click. Browsers can still send pointer events to a disabled button.
    if (disabled || event.button !== 0 || event.ctrlKey) {
      return;
    }

    onFinish();
  }

  return (
    <div className="relative">
      {arrowOn && <DownArrow />}
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled}
        onPointerDown={handlePointerDown}
        className="h-16 cursor-pointer rounded-xl bg-accent px-8 text-3xl font-bold text-white disabled:cursor-default disabled:opacity-50"
      >
        {label}
      </button>
    </div>
  );
}

export default FinishedButton;
