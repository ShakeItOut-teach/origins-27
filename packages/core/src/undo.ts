/**
 * Annuler pendant une minute (QV-12, ADR 0082) : un chantier, une évolution ou une naissance
 * qu'on vient de lancer se reprend, et tout ce qui a été payé est rendu. Passé la minute, ou dès
 * que ce qui a été lancé a avancé (une naissance, un autre niveau), qu'un chantier a été mis en
 * file derrière lui, ou qu'un accélérateur y a été dépensé, il n'y a plus rien à annuler.
 */
import { RESOURCE_IDS } from "@o27/data";
import type { UndoTarget } from "@o27/data";
import type { OrderErrorCode, PlayerState, Step } from "./types";
import { undoWindow } from "./undo-window";

/** Ce que l'annulation retire de l'état : le chantier (la file est vide), l'évolution, les naissances. */
function withdraw(state: PlayerState, target: UndoTarget): Step {
  if (target === "construction") return { state: { ...state, construction: null }, events: [] };
  if (target === "research") return { state: { ...state, research: null }, events: [] };
  return { state: { ...state, training: null }, events: [] };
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
  return withdraw({ ...state, resources, undo: null }, target);
}
