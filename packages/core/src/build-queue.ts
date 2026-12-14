/** La file des chantiers (sortie de apply.ts, au-dessus du plafond de lignes). */
import type { OrderErrorCode, PlayerState, Step } from "./types";

/** Retirer le dernier chantier de la file : ce qu'il avait coûté est rendu. */
export function unqueue(state: PlayerState): Step | { readonly error: OrderErrorCode } {
  const last = state.buildQueue.at(-1);
  if (last === undefined) return { error: "queueEmpty" };
  return {
    state: {
      ...state,
      resources: {
        ...state.resources,
        sugar: state.resources.sugar + last.paid.sugar,
        bricks: state.resources.bricks + last.paid.bricks,
      },
      buildQueue: state.buildQueue.slice(0, -1),
    },
    events: [
      {
        type: "constructionUnqueued",
        at: state.now,
        organelle: last.organelle,
        toLevel: last.toLevel,
      },
    ],
  };
}
