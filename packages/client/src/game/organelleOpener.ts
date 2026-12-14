/**
 * Ouvrir la fiche d'un bâtiment depuis n'importe quel écran (ADR 0104) : un refus qui nomme un
 * bâtiment. `App` fournit le geste : la fiche monte sur la page où l'on est, qui reste
 * dessous ; une fois le bâtiment lancé, on y est encore pour finir ce qu'on voulait faire.
 */
import type { OrganelleId } from "@o27/data";
import { createContext, useContext } from "react";

/** Le geste qui ouvre la fiche ; hors de l'application (un test), il ne fait rien. */
export const OrganelleOpener = createContext<(id: OrganelleId) => void>(() => undefined);

export function useOpenOrganelle(): (id: OrganelleId) => void {
  return useContext(OrganelleOpener);
}
