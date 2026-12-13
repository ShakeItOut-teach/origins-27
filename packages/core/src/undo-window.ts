/**
 * La fenêtre d'annulation (QV-12, ADR 0082) : ce qu'on vient de lancer reste annulable pendant
 * une minute, tant qu'il n'a pas avancé. Sans dépendance aux ordres : les lancements
 * (chantier, évolution, naissances) l'ouvrent eux-mêmes. Pour des naissances, ce sont les
 * dernières cellules ajoutées à la file (ADR 0096).
 */
import { UNDO } from "@o27/data";
import type { ResourceId } from "@o27/data";
import { lastBirthsWaiting } from "./birth-tail";
import type { PlayerState, UndoWindow } from "./types";

/** Ouvre la fenêtre d'annulation de ce qui vient d'être lancé, payé `paid`. */
export function openUndo(
  state: PlayerState,
  launched: Pick<UndoWindow, "target" | "what" | "level">,
  paid: Readonly<Record<ResourceId, number>>,
): PlayerState {
  const until = state.now + UNDO.seconds * 1000;
  return { ...state, undo: { ...launched, until, paid } };
}

/** Ce qui a été lancé est-il toujours là, sans avoir avancé, et rien n'en dépend-il ? */
function untouched(state: PlayerState, undo: UndoWindow): boolean {
  switch (undo.target) {
    case "construction":
      // Un chantier mis en file derrière lui partirait de l'ancien niveau : annuler ferait
      // sauter un niveau sans le payer. La fenêtre se ferme dès que la file n'est plus vide.
      return (
        state.construction?.organelle === undo.what &&
        state.construction.toLevel === undo.level &&
        state.buildQueue.length === 0
      );
    case "research":
      return state.research?.evolution === undo.what && state.research.toLevel === undo.level;
    case "training":
      // Aucune des cellules ajoutées n'est née : le dernier lot en garde encore autant.
      return lastBirthsWaiting(state, undo.what, undo.level);
  }
}

/** La fenêtre encore ouverte : la minute n'est pas passée et rien n'a avancé ; sinon `null`. */
export function undoWindow(state: PlayerState): UndoWindow | null {
  const undo = state.undo;
  if (undo === null || state.now > undo.until) return null;
  return untouched(state, undo) ? undo : null;
}

/** Une fenêtre passée ou dont le lancement a avancé s'efface : la sauvegarde n'en garde pas trace. */
export function closeStaleUndo(state: PlayerState): PlayerState {
  return state.undo !== null && undoWindow(state) === null ? { ...state, undo: null } : state;
}
