import type { PlayerState } from "@o27/core";
import type { CancelTarget, Order } from "@o27/data";
import { useRef } from "react";
import { isTooSoon } from "../game/doubleSend";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { undoOrder } from "../game/undo";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: CancelTarget;
  readonly onOrder: (order: Order) => void;
}

export function UndoButton({ state, lang, target, onOrder }: Props) {
  const last = useRef<number | null>(null);
  const order = undoOrder(state, target);
  if (order === null) return null;
  return (
    <button
      type="button"
      className="button button-small button-quiet"
      data-testid={`undo-${target}`}
      onClick={({ timeStamp }) => {
        if (isTooSoon(last.current, timeStamp)) return;
        last.current = timeStamp;
        onOrder(order);
        noteGesture(target === "splicing" ? "spliceUndo" : "undo");
      }}
    >
      {translate(lang, "action.undo")}
    </button>
  );
}
