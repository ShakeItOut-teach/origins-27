/**
 * Une fiche d'organite ne monte qu'à mi-écran (décision du propriétaire, 08/12/2026) : le bouton
 * qu'un tuto montre peut être plus bas, hors de vue. On le ramène au milieu de sa fiche, une
 * seule fois par élément, pour ne pas reprendre la main au joueur qui fait défiler.
 */

/** Une fiche, reconnue à son rôle et non à son style. */
export const SHEET = '[role="dialog"]';

/** Ce qu'il faut d'un élément pour le ramener dans la vue de sa fiche. */
export interface Revealable {
  readonly closest: (selector: string) => unknown;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

/** Vrai si l'élément vient d'être ramené dans la vue de sa fiche. */
export function revealInSheet(element: Revealable, done: WeakSet<object>): boolean {
  if (done.has(element) || element.closest(SHEET) === null) return false;
  done.add(element);
  element.scrollIntoView({ block: "center" });
  return true;
}
