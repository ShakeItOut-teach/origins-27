/**
 * « Voir sur la carte » depuis un rapport de combat (ADR 0063) : le rapport demande une case et
 * se ferme, l'onglet Carte s'ouvre (ADR 0062), l'océan s'ouvre centré dessus et la marque.
 * Un petit relais entre écrans qui ne se connaissent pas, pour ne pas faire grossir `App`.
 * La logique est en fonctions simples, testées ; les hooks ne font que les brancher.
 */
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import type { Dispatch, SetStateAction } from "react";
import { centerCamera } from "./worldView";
import type { WorldCamera } from "./worldView";

export interface Spot {
  readonly x: number;
  readonly y: number;
}

type Listener = () => void;

/**
 * La case demandée ; `fresh` tant que la carte ne s'est pas encore centrée dessus ; `marked` si
 * elle porte la marque de l'autre camp (un rapport de combat), pas pour un simple cadrage.
 */
let focus: { readonly spot: Spot; readonly fresh: boolean; readonly marked: boolean } | null = null;
/** Ceux qui réagissent à une demande, et ceux qui suivent la case marquée. */
const requests = new Set<Listener>();
const changes = new Set<Listener>();

function listen(set: Set<Listener>, listener: Listener): () => void {
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}

function setFocus(next: typeof focus): void {
  focus = next;
  for (const listener of [...changes]) listener();
}

/** Écoute les demandes de case ; renvoie de quoi arrêter d'écouter. */
export function onMapFocusRequest(listener: Listener): () => void {
  return listen(requests, listener);
}

/** Demande à la carte de l'océan de montrer cette case, marquée. */
export function requestMapFocus(spot: Spot): void {
  setFocus({ spot, fresh: true, marked: true });
  for (const listener of [...requests]) listener();
}

/**
 * Demande à la carte de l'océan de se centrer sur cette case, sans la marquer : la cellule du
 * joueur, quand une attaque approche (ADR 0102).
 */
export function requestMapCenter(spot: Spot): void {
  setFocus({ spot, fresh: true, marked: false });
  for (const listener of [...requests]) listener();
}

/** La case marquée sur la carte ; `null` sans demande, ou pour un simple cadrage. */
export function focusedSpot(): Spot | null {
  return focus?.marked === true ? focus.spot : null;
}

/** Une case attend d'être montrée : la carte n'est pas encore centrée dessus. */
export function hasFreshFocus(): boolean {
  return focus?.fresh === true;
}

/** La carte se centre sur la case : elle la rend une seule fois, puis plus jamais. */
export function takeFreshFocus(): Spot | null {
  if (focus?.fresh !== true) return null;
  const spot = focus.spot;
  // Un simple cadrage s'oublie une fois fait ; une case marquée le reste.
  setFocus(focus.marked ? { ...focus, fresh: false } : null);
  return spot;
}

/** Oublie la case : la marque s'efface. */
export function clearMapFocus(): void {
  setFocus(null);
}

/** Le cadrage de départ de l'océan : sur la case qui attend d'être montrée, sinon tel quel. */
export function focusCamera(start: WorldCamera): WorldCamera {
  return focus?.fresh === true ? centerCamera(start, focus.spot) : start;
}

/** Ce qu'une demande fait aux onglets : l'onglet Carte s'ouvre, sur sa carte (ADR 0062). */
export function mapTabOnFocus(go: (tab: "map", rubric: "chart") => void): Listener {
  return () => {
    go("map", "chart");
  };
}

/** Ce qu'une demande fait à la goutte : elle recule jusqu'à l'océan. */
export function farOnFocus(setFar: (far: boolean) => void): Listener {
  return () => {
    setFar(true);
  };
}

/** Revenir à la vue proche efface la marque ; s'éloigner la garde. */
export function leaveFar(setFar: (far: boolean) => void): (far: boolean) => void {
  return (far) => {
    if (!far) clearMapFocus();
    setFar(far);
  };
}

/** La case marquée, suivie par l'écran. */
export function useMapFocusSpot(): Spot | null {
  return useSyncExternalStore((listener) => listen(changes, listener), focusedSpot, focusedSpot);
}

/** Une case demandée ouvre l'onglet Carte, d'où que vienne la demande. */
export function useMapTabOnFocus(go: (tab: "map", rubric: "chart") => void): void {
  useEffect(() => onMapFocusRequest(mapTabOnFocus(go)), [go]);
}

/**
 * La goutte reculée jusqu'à l'océan : une case demandée l'ouvre, même si la carte se monte
 * après la demande (elle se charge à la demande). Revenir à la vue proche efface la marque.
 */
export function useFarOnFocus(): [boolean, (far: boolean) => void] {
  const [far, setFar] = useState(hasFreshFocus);
  useEffect(() => onMapFocusRequest(farOnFocus(setFar)), []);
  return [far, leaveFar(setFar)];
}

/** Le cadrage de l'océan : centré une seule fois sur la case demandée, sinon sur la cellule. */
export function useFocusCamera(
  home: Spot,
  span: number,
): [WorldCamera, Dispatch<SetStateAction<WorldCamera>>] {
  const [camera, setCamera] = useState(() => focusCamera({ x: home.x, y: home.y, span }));
  useLayoutEffect(() => {
    const shown = (): void => {
      const spot = takeFreshFocus();
      if (spot !== null) setCamera((current) => centerCamera(current, spot));
    };
    shown();
    return onMapFocusRequest(shown);
  }, []);
  return [camera, setCamera];
}
