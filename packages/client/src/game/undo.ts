/**
 * « Annuler » dans la minute (QV-12, ADR 0082) : ce que le bouton montre. La règle est celle du
 * moteur (`undoWindow`) ; ici, seulement l'ordre à envoyer et les secondes qui restent.
 */
import { undoClosesAt, undoWindow } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { Order, UndoTarget } from "@o27/data";

export interface UndoChoice {
  readonly order: Order;
  /**
   * Les secondes qui restent avant que la fenêtre se ferme (la minute, ou plus tôt à la première
   * naissance), arrondies au-dessus : jamais « 0 s » tant que le bouton est là.
   */
  readonly seconds: number;
}

/** L'annulation offerte pour `target`, ou `null` quand il n'y a rien à annuler. */
export function undoChoice(state: PlayerState, target: UndoTarget): UndoChoice | null {
  const open = undoWindow(state);
  if (open === null || open.target !== target) return null;
  return {
    order: { type: "undoStart", target },
    seconds: Math.max(1, Math.ceil((undoClosesAt(state, open) - state.now) / 1000)),
  };
}
