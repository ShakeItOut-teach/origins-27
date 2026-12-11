/**
 * Sur un téléphone, on revient souvent dans le jeu sans recharger la page. Quand elle se cache,
 * le joueur part : le jeu pose le cliché de sa présence. Quand elle revient, il redemande ce qui
 * s'est passé — une attaque d'un humain y compris, que seule une visite au serveur fait voir.
 */
import type { GameStore } from "./store";

/** La page, vue du jeu : cachée ou non, et l'événement qui le dit. */
export interface VisiblePage {
  readonly hidden: boolean;
  readonly addEventListener: (type: "visibilitychange", listener: () => void) => void;
  readonly removeEventListener: (type: "visibilitychange", listener: () => void) => void;
}

/** Suit la page cachée puis revenue ; rend de quoi arrêter de la suivre. */
export function followVisibility(
  page: VisiblePage,
  store: Pick<GameStore, "leave" | "back">,
): () => void {
  const changed = (): void => {
    if (page.hidden) store.leave();
    else store.back();
  };
  page.addEventListener("visibilitychange", changed);
  return () => {
    page.removeEventListener("visibilitychange", changed);
  };
}
