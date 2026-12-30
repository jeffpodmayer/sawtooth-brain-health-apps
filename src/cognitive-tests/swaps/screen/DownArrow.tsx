// An arrow pointing down at a button below the form (a keypad key, or Finished), drawn like the arrows on
// the form. It sits just above the button and doesn't take clicks.

function DownArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 70"
      className="pointer-events-none absolute bottom-full left-1/2 mb-1 h-[70px] w-10 -translate-x-1/2 fill-ink"
    >
      <line x1={20} y1={0} x2={20} y2={46} strokeWidth={5} className="stroke-ink" />
      <polygon points="20,70 4,46 36,46" />
    </svg>
  );
}

export default DownArrow;
