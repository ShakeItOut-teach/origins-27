import type { PlayerState } from "@o27/core";
import type { Order, UndoTarget } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { undoChoice } from "../game/undo";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: UndoTarget;
  readonly onOrder: (order: Order) => void;
}

/**
 * « Annuler » pendant la minute qui suit un lancement (QV-12, ADR 0082) : tout ce qui a été payé
 * revient. Passé la minute, ou dès que ce qui a été lancé a avancé, le bouton n'existe plus.
 */
export function UndoButton({ state, lang, target, onOrder }: Props) {
  const choice = undoChoice(state, target);
  if (choice === null) return null;
  return (
    <button
      type="button"
      className="button button-small button-quiet"
      data-testid={`undo-${target}`}
      onClick={() => {
        onOrder(choice.order);
        noteGesture("undo");
      }}
    >
      {fillText(translate(lang, "action.undo"), { s: choice.seconds })}
    </button>
  );
}
