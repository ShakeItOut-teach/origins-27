import type { PlayerState } from "@o27/core";
import { useEffect, useSyncExternalStore } from "react";
import { firstRowChoice } from "./geneGrid";
import type { Place } from "./tabs";

export { geneRowReady } from "./geneGrid";

let closedSeason: number | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const readClosed = (): number | null => closedSeason;

export function closeFirstRow(season: number): void {
  closedSeason = season;
  for (const listener of listeners) listener();
}

/** Pour les tests : la fenêtre redevient possible, comme à une nouvelle visite. */
export function reopenFirstRow(): void {
  closedSeason = null;
  for (const listener of listeners) listener();
}

export function firstRowShown(
  state: PlayerState,
  here: Place,
  visible: boolean,
  closedNow: boolean,
): boolean {
  return !closedNow && here.rubric !== "genes" && firstRowChoice(state, visible);
}

export function useFirstRowOpen(state: PlayerState, here: Place, visible: boolean): boolean {
  const season = state.seasonStart;
  const closedNow = useSyncExternalStore(subscribe, readClosed, readClosed) === season;
  const onGenes = here.rubric === "genes";
  useEffect(() => {
    if (onGenes) closeFirstRow(season);
  }, [onGenes, season]);
  return firstRowShown(state, here, visible, closedNow);
}
