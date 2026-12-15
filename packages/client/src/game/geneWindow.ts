/**
 * La fenêtre de la première ligne de gènes (ADR 0112) : quand elle s'ouvre, et sa fermeture.
 * Elle se ferme comme toute fenêtre (G-17) ; fermée, elle ne revient pas de la visite : la ligne
 * se choisit dans Évoluer › Gènes, que la pastille de l'onglet signale (`geneRowReady`). Elle ne
 * s'ouvre pas non plus sur la grille elle-même, qui offre déjà le même choix.
 */
import type { PlayerState } from "@o27/core";
import { useSyncExternalStore } from "react";
import { firstRowChoice } from "./geneGrid";
import type { Place } from "./tabs";

export { geneRowReady } from "./geneGrid";

let closed = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const isClosed = (): boolean => closed;

/** Le joueur ferme la fenêtre : la croix, Échap ou le voile. */
export function closeFirstRow(): void {
  closed = true;
  for (const listener of listeners) listener();
}

/** Pour les tests : la fenêtre redevient possible, comme à une nouvelle visite. */
export function reopenFirstRow(): void {
  closed = false;
  for (const listener of listeners) listener();
}

/** La fenêtre s'ouvre-t-elle ? La ligne 1 à prendre, pas fermée, et pas déjà sur la grille. */
export function firstRowShown(
  state: PlayerState,
  here: Place,
  visible: boolean,
  closedNow: boolean,
): boolean {
  return !closedNow && here.rubric !== "genes" && firstRowChoice(state, visible);
}

/** La même chose, suivie : la fenêtre disparaît dès que le joueur la ferme. */
export function useFirstRowChoice(state: PlayerState, here: Place, visible: boolean): boolean {
  const closedNow = useSyncExternalStore(subscribe, isClosed, isClosed);
  return firstRowShown(state, here, visible, closedNow);
}
