// The 1–7 number pad below the SWAPS grid. A press counts on pointer down, as in Trail Making.
// Nothing listens for clicks, so Space and Enter do nothing (SPEC: the keyboard does nothing).
// The script can point an arrow down at one key, or at the middle key for the whole pad (SW3, SW6).

import type { PointerEvent } from "react";
import DownArrow from "./DownArrow";

const numbers = [1, 2, 3, 4, 5, 6, 7] as const;

type NumberPadProps = {
  disabled?: boolean;
  // A key number, or "all" for the whole pad.
  arrowOn?: string | null;
  // A key the demo shows being pressed (SW6): solid teal, at full strength even while the pad is off.
  pressedKey?: number | null;
  onPick: (number: number) => void;
};

const keyBase = "h-16 w-20 cursor-pointer rounded-xl border-2 border-accent text-3xl font-bold disabled:cursor-default";
const keyUp = `${keyBase} bg-white text-accent`;
const keyDown = `${keyBase} bg-accent text-white animate-key-press motion-reduce:animate-none`;

function NumberPad({ disabled = false, arrowOn = null, pressedKey = null, onPick }: NumberPadProps) {
  const arrowKey = arrowOn === "all" ? 4 : arrowOn === null ? null : Number(arrowOn);
  // While the script shows the pad (an arrow on it, or a key pressed), it's drawn at full strength, so the
  // example click looks like a real one. Otherwise an off pad is faded. It still can't be clicked until it's on.
  const shown = arrowOn !== null || pressedKey !== null;
  const keyIdle = shown ? keyUp : `${keyUp} disabled:opacity-50`;

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, number: number) {
    // On a Mac, Ctrl + click is a right-click. Browsers can still send pointer events to a disabled button.
    if (disabled || event.button !== 0 || event.ctrlKey) {
      return;
    }

    onPick(number);
  }

  return (
    <div role="group" aria-label="Number pad" className="flex justify-center gap-3 select-none">
      {numbers.map((number) => (
        <div key={number} className="relative">
          {arrowKey === number && <DownArrow />}
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            onPointerDown={(event) => handlePointerDown(event, number)}
            className={number === pressedKey ? keyDown : keyIdle}
          >
            {number}
          </button>
        </div>
      ))}
    </div>
  );
}

export default NumberPad;
