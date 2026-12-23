/**
 * « Voir sur la carte » depuis un rapport de combat (ADR 0063) : le rapport demande une case et
 * se ferme, l'onglet Carte s'ouvre (ADR 0062), et la carte ouvre la fiche de ce qui s'y trouve
 * (ADR 0143).
 * Un petit relais entre écrans qui ne se connaissent pas, pour ne pas faire grossir `App`.
 * La logique est en fonctions simples, testées ; les hooks ne font que les brancher.
 */
import { useEffect, useLayoutEffect } from "react";

export interface Spot {
  readonly x: number;
  readonly y: number;
}

type Listener = () => void;

/**
 * Une case demandée : `marked` si elle porte la marque de l'autre camp (un rapport de combat),
 * pas pour un simple cadrage. La carte la prend une seule fois, avec ce drapeau.
 */
export interface FocusRequest {
  readonly spot: Spot;
  readonly marked: boolean;
}

/** La demande pas encore prise par la carte. */
let focus: FocusRequest | null = null;
/** Ceux qui réagissent à une demande (l'onglet Carte, la carte déjà montée). */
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
export function requestMapFocus(spot: Spot): void {
  ask({ spot, marked: true });
}

/**
 * Demande à la carte de l'océan de se centrer sur cette case, sans la marquer : la cellule du
 * joueur, quand une attaque approche (ADR 0102).
 */
export function requestMapCenter(spot: Spot): void {
  ask({ spot, marked: false });
}

/** La carte prend la case demandée : une seule fois, puis plus rien jusqu'à la demande suivante. */
export function takeFreshFocus(): FocusRequest | null {
  const taken = focus;
  focus = null;
  return taken;
}

/** Ce que fait la carte d'une case demandée : ouvrir une fiche, centrer, ou marquer la case. */
export type FocusMove =
  | { readonly kind: "open"; readonly id: string }
  | { readonly kind: "center" }
  | { readonly kind: "mark" }
  | null;

/**
 * La case d'un rapport (marquée) ouvre la fiche de l'organisme qui s'y trouve, sinon se marque
 * sur l'océan ; un simple cadrage (la bande d'attaque, ADR 0102) centre la carte sans marque.
 */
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

/**
 * La carte reçoit la case demandée (ADR 0143) : une seule fois, même si elle se monte après la
 * demande (elle se charge à la demande), avec `marked` pour ne marquer que l'autre camp. Elle y
 * ouvre la fiche de l'organisme qui s'y trouve, ou se pose sur la case. Cachée, elle ne prend
 * rien : la demande attend le rendu où la carte s'affiche, après son atterrissage (T1-45).
 */
export function useFocusSpot(shown: (spot: Spot, marked: boolean) => void, hidden = false): void {
  useLayoutEffect(() => {
    if (hidden) return;
    const take = (): void => {
      const taken = takeFreshFocus();
      if (taken !== null) shown(taken.spot, taken.marked);
    };
    take();
    return onMapFocusRequest(take);
  }, [shown, hidden]);
}
