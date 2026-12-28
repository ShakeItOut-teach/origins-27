/**
 * Annuler pendant une minute (QV-12, ADR 0082) : un chantier, une évolution ou une naissance
 * qu'on vient de lancer se reprend, et tout ce qui a été payé est rendu. Passé la minute, ou dès
 * que ce qui a été lancé a avancé (une naissance, un autre niveau), qu'un chantier a été mis en
 * file derrière lui, ou qu'un accélérateur y a été dépensé, il n'y a plus rien à annuler.
 */
import { RESOURCE_IDS } from "@o27/data";
import type { CancelTarget } from "@o27/data";
import { dropLastBirths } from "./birth-queue";
import { cancelSplicing } from "./splicing";
import type { OrderErrorCode, PlayerState, Step, UndoWindow } from "./types";
import { undoWindow } from "./undo-window";

function withdrawResearch(state: PlayerState): Step {
  const { research, now } = state;
  if (research === null) return { state, events: [] };
  const { evolution, toLevel } = research;
  return {
    state: { ...state, research: null },
    events: [{ type: "evolutionUndone", at: now, evolution, level: toLevel }],
  };
}

/**
 * Ce que l'annulation retire de l'état : le chantier (la file est vide), l'évolution, ou les
 * dernières cellules ajoutées à la file des naissances (ADR 0096).
 */
function withdraw(state: PlayerState, undo: UndoWindow): Step {
  if (undo.target === "construction")
    return { state: { ...state, construction: null }, events: [] };
  if (undo.target === "research") return withdrawResearch(state);
  return { state: dropLastBirths(state, undo.level, undo.paid), events: [] };
}

/** L'ordre « annuler » : tout ce qui a été payé revient, ce qui a été lancé disparaît. */
export function undoStart(
  state: PlayerState,
  target: CancelTarget,
): Step | { readonly error: OrderErrorCode } {
  if (target === "splicing") return cancelSplicing(state);
  const undo = undoWindow(state);
  if (undo === null || undo.target !== target) return { error: "nothingToUndo" };
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] += undo.paid[id];
  return withdraw({ ...state, resources, undo: null }, undo);
}
