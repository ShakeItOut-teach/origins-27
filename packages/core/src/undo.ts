/**
 * Annuler pendant une minute (QV-12, ADR 0082) : un chantier, une évolution ou une naissance
 * qu'on vient de lancer se reprend, et tout ce qui a été payé est rendu. Passé la minute, ou dès
 * que ce qui a été lancé a avancé (une naissance, un autre niveau), qu'un chantier a été mis en
 * file derrière lui, ou qu'un accélérateur y a été dépensé, il n'y a plus rien à annuler.
 */
import { RESOURCE_IDS } from "@o27/data";
import type { UndoTarget } from "@o27/data";
import { dropLastBirths, lastBirthsStartAt } from "./birth-queue";
import type { OrderErrorCode, PlayerState, Step, UndoWindow } from "./types";
import { undoWindow } from "./undo-window";

/**
 * Ce que l'annulation retire de l'état : le chantier (la file est vide), l'évolution, ou les
 * dernières cellules ajoutées à la file des naissances (ADR 0096).
 */
function withdraw(state: PlayerState, undo: UndoWindow): Step {
  if (undo.target === "construction")
    return { state: { ...state, construction: null }, events: [] };
  if (undo.target === "research") return { state: { ...state, research: null }, events: [] };
  return { state: dropLastBirths(state, undo.level, undo.paid), events: [] };
}

/** L'ordre « annuler » : tout ce qui a été payé revient, ce qui a été lancé disparaît. */
export function undoStart(
  state: PlayerState,
  target: UndoTarget,
): Step | { readonly error: OrderErrorCode } {
  const undo = undoWindow(state);
  if (undo === null || undo.target !== target) return { error: "nothingToUndo" };
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] += undo.paid[id];
  return withdraw({ ...state, resources, undo: null }, undo);
}

/**
 * L'instant où la fenêtre se ferme : la fin de la minute, ou plus tôt si ce qui a été lancé
 * avance avant (la naissance d'une des cellules ajoutées, la fin du chantier ou de l'évolution).
 */
export function undoClosesAt(state: PlayerState, undo: UndoWindow): number {
  const moves =
    undo.target === "construction"
      ? state.construction?.endsAt
      : undo.target === "research"
        ? state.research?.endsAt
        : lastBirthsStartAt(state, undo.level);
  return Math.min(undo.until, moves ?? undo.until);
}
