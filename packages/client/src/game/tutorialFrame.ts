/**
 * Le cadre du tuto posé sur l'élément lui-même (ADR 0092, demande du propriétaire du 10/12/2026 :
 * « Il faut que ce soit encadré sans aucun calcul »). On ne mesure plus sa place à l'écran pour
 * dessiner un anneau par-dessus : l'élément montré porte une marque, et sa feuille de style
 * (`ui/TutorialLayer.css`) le cerne, et `ui/TutorialGuideArt.css` y colle le guide (ADR 0137). Il défile, bouge et disparaît avec
 * lui.
 */

/** La marque posée sur l'élément que montre le tuto. */
export const FRAME = "data-tuto-ring";

export const ALSO = "data-tuto-also";

/** Ce qu'il faut d'un élément pour le marquer. */
export interface Framable {
  readonly setAttribute: (name: string, value: string) => void;
  readonly removeAttribute: (name: string) => void;
}

/**
 * La valeur de la marque. Un élément qui n'est pas déjà placé (`position: static`) reçoit
 * « anchor » : sa feuille le rend `relative`, pour que le guide s'accroche à lui et non à un
 * parent. Sur un élément déjà placé, rien ne change de sa mise en page.
 */
export const frameValue = (position: string): string => (position === "static" ? "anchor" : "");

/**
 * Retire la marque de l'élément d'avant, la pose sur le nouveau (ou sur aucun). Un élément déjà
 * encadré garde sa marque telle quelle : rendu relatif par elle, il ne doit pas la perdre au
 * passage suivant, sans quoi le guide s'accrocherait à un parent.
 */
export function moveFrame(
  previous: Framable | null,
  next: { readonly element: Framable; readonly position: string } | null,
): void {
  if (previous === next?.element) return;
  previous?.removeAttribute(FRAME);
  next?.element.setAttribute(FRAME, frameValue(next.position));
}

export function moveAlso<T extends Framable>(
  previous: ReadonlySet<T>,
  next: readonly T[],
): ReadonlySet<T> {
  const kept = new Set(next);
  for (const element of previous) if (!kept.has(element)) element.removeAttribute(ALSO);
  for (const element of kept) if (!previous.has(element)) element.setAttribute(ALSO, "");
  return kept;
}
