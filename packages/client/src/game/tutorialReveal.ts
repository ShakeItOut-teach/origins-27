/**
 * Une fiche d'organite ne monte qu'à mi-écran (décision du propriétaire, 08/12/2026) : le bouton
 * qu'un tuto montre peut être sous son bord, hors de vue. On le ramène au milieu de sa fiche, une
 * seule fois par élément, pour ne pas reprendre la main au joueur qui fait défiler. Un élément
 * déjà entièrement visible ne fait rien bouger.
 */

/** Une fiche ou une fenêtre, reconnue à son rôle et non à son style. */
export const SHEET = '[role="dialog"]';

/** Le haut et le bas d'une boîte à l'écran. */
interface Box {
  readonly top: number;
  readonly bottom: number;
}

/** Ce qu'il faut d'un élément pour le ramener dans la vue de sa fiche. */
export interface Revealable {
  readonly closest: (selector: string) => { readonly getBoundingClientRect: () => Box } | null;
  readonly getBoundingClientRect: () => Box;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

/** Vrai si l'élément vient d'être ramené dans la vue de sa fiche. */
export function revealInSheet(element: Revealable, done: WeakSet<object>): boolean {
  if (done.has(element)) return false;
  const sheet = element.closest(SHEET);
  if (sheet === null) return false;
  done.add(element);
  const box = element.getBoundingClientRect();
  const room = sheet.getBoundingClientRect();
  if (box.top >= room.top && box.bottom <= room.bottom) return false;
  element.scrollIntoView({ block: "center" });
  return true;
}
