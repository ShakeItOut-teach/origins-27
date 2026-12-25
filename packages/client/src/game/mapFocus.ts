import { useEffect, useLayoutEffect } from "react";

export interface Spot {
  readonly x: number;
  readonly y: number;
}

type Listener = () => void;

export interface FocusRequest {
  readonly spot: Spot;
  readonly marked: boolean;
  readonly id?: string;
}

let focus: FocusRequest | null = null;
const requests = new Set<Listener>();

function ask(next: FocusRequest): void {
  focus = next;
  for (const listener of [...requests]) listener();
}

/** Écoute les demandes de case ; renvoie de quoi arrêter d'écouter. */
export function onMapFocusRequest(listener: Listener): () => void {
  requests.add(listener);
  return () => {
    requests.delete(listener);
  };
}

/** Demande à la carte de l'océan de montrer cette case, marquée. */
export function requestMapFocus(spot: Spot, id?: string): void {
  ask({ spot, marked: true, ...(id === undefined ? {} : { id }) });
}

/**
 * Demande à la carte de l'océan de se centrer sur cette case, sans la marquer : la cellule du
 * joueur, quand une attaque approche (ADR 0102).
 */
export function requestMapCenter(spot: Spot): void {
  ask({ spot, marked: false });
}

export function takeFreshFocus(): FocusRequest | null {
  const taken = focus;
  focus = null;
  return taken;
}

export type FocusMove =
  | { readonly kind: "open"; readonly id: string }
  | { readonly kind: "center" }
  | { readonly kind: "mark" }
  | null;

export function focusMove(marked: boolean, found: string | null, world: boolean): FocusMove {
  if (!marked) return { kind: "center" };
  if (found !== null) return { kind: "open", id: found };
  return world ? { kind: "mark" } : null;
}

/** Ce qu'une demande fait aux onglets : l'onglet Carte s'ouvre, sur sa carte (ADR 0062). */
export function mapTabOnFocus(go: (tab: "map", rubric: "chart") => void): Listener {
  return () => {
    go("map", "chart");
  };
}

/** Une case demandée ouvre l'onglet Carte, d'où que vienne la demande. */
export function useMapTabOnFocus(go: (tab: "map", rubric: "chart") => void): void {
  useEffect(() => onMapFocusRequest(mapTabOnFocus(go)), [go]);
}

export function useFocusSpot(
  shown: (spot: Spot, marked: boolean, id?: string) => void,
  hidden = false,
): void {
  useLayoutEffect(() => {
    if (hidden) return;
    const take = (): void => {
      const taken = takeFreshFocus();
      if (taken !== null) shown(taken.spot, taken.marked, taken.id);
    };
    take();
    return onMapFocusRequest(take);
  }, [shown, hidden]);
}
