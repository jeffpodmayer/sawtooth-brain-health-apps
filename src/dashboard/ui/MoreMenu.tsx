// A ⋯ menu for the less common actions on a row, such as End session or Discontinue, so the one used most stays
// the only button beside it. Like the Clients list's menu (ClientsMenu): a plain show/hide panel of real buttons.
// Tab reaches them; Esc or a click outside closes it. Choosing an item closes the menu and puts focus back on ⋯,
// so the confirm window an item opens hands focus back there when it closes.
// The panel is fixed to the screen under ⋯, so the visits' card (which clips to its rounded corners) can't cut it
// off; it closes if the page scrolls or the window resizes, so it never drifts from its button.

import { useEffect, useId, useRef, useState } from "react";
import { buttonClass } from "../styles";
import { useDismiss } from "./useDismiss";

export type MoreMenuItem = {
  label: string;
  danger?: boolean; // shown in red, like Discontinue
  onSelect: () => void;
};

type Props = {
  label: string; // heard for ⋯, e.g. "More actions for Trail Making"
  items: MoreMenuItem[];
  size?: "standard" | "small";
};

const itemClass =
  "block w-full px-4 py-3 text-left hover:bg-hover focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-accent";

function MoreMenu({ label, items, size = "standard" }: Props) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, right: 0 });
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useDismiss(open, setOpen, wrapperRef, buttonRef);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function toggle() {
    const button = buttonRef.current?.getBoundingClientRect();
    if (!open && button) {
      setPlace({ top: button.bottom + 8, right: document.documentElement.clientWidth - button.right });
    }
    setOpen(!open);
  }

  function choose(item: MoreMenuItem) {
    setOpen(false);
    buttonRef.current?.focus();
    item.onSelect();
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className={buttonClass("secondary", size === "small" ? "iconSmall" : "icon")}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-current">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      <div
        id={panelId}
        hidden={!open}
        style={{ top: place.top, right: place.right }}
        className="fixed z-20 w-56 overflow-hidden rounded-xl border border-line bg-surface py-1 text-base shadow-lg"
      >
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            aria-haspopup="dialog"
            onClick={() => choose(item)}
            className={`${itemClass} ${item.danger ? "text-danger" : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default MoreMenu;
