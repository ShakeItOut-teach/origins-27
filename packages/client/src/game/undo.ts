import { undoWindow } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, UndoTarget } from "@o27/data";

export function undoOrder(state: PlayerState, target: UndoTarget): Order | null {
  return undoWindow(state)?.target === target ? { type: "undoStart", target } : null;
}
