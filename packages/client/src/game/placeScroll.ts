/**
 * Où l'on en était dans chaque page (ADR 0066) : en revenant dans un onglet, sa page s'ouvre à
 * l'endroit où on l'avait laissée. La cellule s'ouvre toujours en haut : elle n'est jamais
 * cachée. Le souvenir dure le temps de la visite ; recharger le jeu repart du haut. Chaque page
 * rouverte plus bas que le haut est comptée (geste `spotBack`).
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import { noteGesture } from "./gestures";
import type { Place } from "./tabs";

/** La hauteur lue dans chaque page, par page. */
export type Spots = ReadonlyMap<string, number>;

/** Le nom d'une page : son onglet et sa rubrique. */
export function placeKey(place: Place): string {
  return `${place.tab}/${place.rubric ?? ""}`;
}

function isCell(key: string): boolean {
  return key.startsWith("cell/");
}

/** Ce qu'on garde en quittant une page : la hauteur où l'on lisait, sauf pour la cellule. */
export function leavePlace(spots: Spots, from: string, y: number): Spots {
  if (isCell(from)) return spots;
  const next = new Map(spots);
  next.set(from, Math.max(0, Math.round(y)));
  return next;
}

/** La hauteur où rouvrir une page : celle qu'on y avait laissée, le haut sinon. */
export function spotAt(spots: Spots, key: string): number {
  return isCell(key) ? 0 : (spots.get(key) ?? 0);
}

/**
 * Suit la hauteur lue dans la page ouverte ; quand la page change, garde celle de la page
 * quittée et rouvre la nouvelle à la sienne. La hauteur est lue au fil du défilement, et
 * encore au moment où l'on touche l'écran ou une touche, juste avant de changer d'onglet : au
 * moment du changement, la nouvelle page est déjà posée et la hauteur du navigateur ne dit
 * plus rien de l'ancienne.
 */
export function useRememberedScroll(here: Place): void {
  const spots = useRef<Spots>(new Map());
  const lastY = useRef(0);
  const shown = useRef<string | null>(null);
  const key = placeKey(here);
  useEffect(() => {
    const read = (): void => {
      lastY.current = window.scrollY;
    };
    const events = ["scroll", "pointerdown", "keydown"] as const;
    for (const event of events)
      window.addEventListener(event, read, { passive: true, capture: true });
    return () => {
      for (const event of events) window.removeEventListener(event, read, { capture: true });
    };
  }, []);
  useLayoutEffect(() => {
    if (shown.current !== null)
      spots.current = leavePlace(spots.current, shown.current, lastY.current);
    shown.current = key;
    const y = spotAt(spots.current, key);
    // Rouvrir plus bas que le haut, c'est la nouveauté : on la compte (C-17).
    if (y > 0) noteGesture("spotBack");
    window.scrollTo(0, y);
    lastY.current = y;
  }, [key]);
}
