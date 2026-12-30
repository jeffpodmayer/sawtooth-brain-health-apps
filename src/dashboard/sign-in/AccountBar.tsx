// The signed-in administrator's name and a Sign out link, at the top right of every dashboard page (8.9).
// No menu: signing out is one click.

import { textButtonClass } from "../styles";
import { supabase } from "../supabase";

function AccountBar({ displayName }: { displayName: string | null }) {
  return (
    <div className="flex items-center gap-3 text-base">
      {displayName && (
        <>
          <span className="text-ink-muted">{displayName}</span>
          {/* A thin upright line between the name and Sign out. */}
          <span aria-hidden="true" className="h-4 w-px bg-field-line" />
        </>
      )}
      <button
        type="button"
        onClick={() => supabase.auth.signOut()}
        // Pulled left by its own padding, so "Sign out" sits as far from the divider as the name does. The padding
        // is small enough that the hover shape stops short of the divider.
        className={`-ml-2 h-9 px-2 text-base ${textButtonClass}`}
      >
        Sign out
      </button>
    </div>
  );
}

export default AccountBar;
