import { useState } from "react";
import type { ReactNode } from "react";
import { noteGesture } from "../game/gestures";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly count: number;
  readonly lang: Lang;
  /** Les lignes des cellules filles fermées. */
  readonly children: ReactNode;
}

/** Un toucher sur « Fermées » : déplier est compté (geste `lockedTroops`, règle C-17), replier non. */
export function unfoldClosed(open: boolean): boolean {
  if (!open) noteGesture("lockedTroops");
  return !open;
}

/**
 * Les cellules filles qui attendent encore leurs gènes, repliées sous celles qu'on peut faire
 * naître (ADR 0096) : elles ne noient pas la liste. Un toucher les déplie. Rien s'il n'y en a pas.
 */
export function ClosedTroops({ count, lang, children }: Props) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;
  return (
    <div className="troops-closed">
      <button
        type="button"
        className="troops-closed-toggle"
        aria-expanded={open}
        data-testid="troops-closed"
        onClick={() => {
          setOpen(unfoldClosed(open));
        }}
      >
        {fillText(translate(lang, "centro.closed.title"), { n: count })}
      </button>
      {open && <ul className="troop-list">{children}</ul>}
    </div>
  );
}
