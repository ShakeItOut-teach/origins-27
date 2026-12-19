/**
 * La fenêtre « Aller plus loin » s'ouvre d'elle-même une fois, au bout du chemin ordinaire. Jamais
 * par-dessus une autre fenêtre ou fiche (G-18) : elle attend que l'écran soit libre, puis se montre.
 * L'appareil retient qu'elle a été montrée (règle F-19 : un appareil qui refuse d'écrire ne la
 * remontre pas pour autant pendant l'ouverture).
 */
import { useEffect, useState } from "react";
import { deviceShelf } from "./autoHarvestNotice";
import { useScreenBusy } from "./screenBusy";

/** Où l'appareil retient que la fenêtre a déjà été montrée. */
export const ADVANCED_SEEN_KEY = "o27.plus-loin.vu";

/** Ce que l'écran montre en ce moment, vu de l'App. */
export interface AdvancedScreen {
  /** Tous les organites ouverts sont au bout de leur chemin ordinaire. */
  readonly pathDone: boolean;
  /** Une carte de combat ou le bilan du retour attend ou se montre. */
  readonly news: boolean;
  /** Une fenêtre ou une fiche de l'App : un organite, le compte, l'aide, un coffre, un combat… */
  readonly sheet: boolean;
  /** La fenêtre des premiers gènes, « Choisissez ce qu'elle devient ». */
  readonly choosing: boolean;
  /** Un tuto en cours. */
  readonly tutorial: boolean;
}

/** Vrai quand rien de ce que l'App connaît n'occupe l'écran et que le chemin est au bout. */
export function advancedMayOpen(screen: AdvancedScreen): boolean {
  return screen.pathDone && !screen.news && !screen.sheet && !screen.choosing && !screen.tutorial;
}

/** Le stockage tel que la fenêtre s'en sert. */
type Shelf = Pick<Storage, "getItem" | "setItem">;

/** Déjà montrée sur cet appareil ? Sans appareil lisible, on la dit montrée : rien ne s'impose. */
export function advancedSeen(shelf: Shelf | null): boolean {
  if (shelf === null) return true;
  try {
    return shelf.getItem(ADVANCED_SEEN_KEY) !== null;
  } catch {
    return true;
  }
}

/** Retient qu'elle a été montrée ; un appareil qui refuse d'écrire n'arrête rien. */
export function markAdvancedSeen(shelf: Shelf | null): void {
  try {
    shelf?.setItem(ADVANCED_SEEN_KEY, "1");
  } catch {
    // Navigation privée ou stockage plein : la fenêtre a été montrée, c'est tout.
  }
}

/**
 * Ouvre la fenêtre une fois : quand l'App la permet, que l'appareil ne l'a jamais montrée, et
 * qu'aucune fenêtre, fiche ou bandeau n'est à l'écran (`screenBusy.ts`, l'annonce de l'APEX
 * comprise). Sinon elle attend la prochaine occasion.
 */
export function useAdvancedOnce(open: (value: boolean) => void, screen: AdvancedScreen): void {
  // Montrée pendant cette ouverture : même un appareil qui refuse d'écrire ne la remontre pas.
  const [shown, setShown] = useState(false);
  const due = !shown && advancedMayOpen(screen) && !advancedSeen(deviceShelf());
  const busy = useScreenBusy(due);
  const ready = due && !busy;
  useEffect(() => {
    if (!ready) return;
    markAdvancedSeen(deviceShelf());
    setShown(true);
    open(true);
  }, [ready, open]);
}
