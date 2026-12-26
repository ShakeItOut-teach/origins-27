import { undoWindow } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CancelTarget, Order } from "@o27/data";

export function undoOrder(state: PlayerState, target: CancelTarget): Order | null {
  if (target === "splicing") return state.splicing === null ? null : { type: "undoStart", target };
  return undoWindow(state)?.target === target ? { type: "undoStart", target } : null;
}
