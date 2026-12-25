import type { PlayerState } from "@o27/core";
import type { Order, UndoTarget } from "@o27/data";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { undoOrder } from "../game/undo";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: UndoTarget;
  readonly onOrder: (order: Order) => void;
}

export function UndoButton({ state, lang, target, onOrder }: Props) {
  const order = undoOrder(state, target);
  if (order === null) return null;
  return (
    <button
      type="button"
      className="button button-small button-quiet"
      data-testid={`undo-${target}`}
      onClick={() => {
        onOrder(order);
        noteGesture("undo");
      }}
    >
      {translate(lang, "action.undo")}
    </button>
  );
}
