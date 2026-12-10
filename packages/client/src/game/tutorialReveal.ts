/**
 * Le bouton qu'un tuto montre peut être hors de vue : sous le bord d'une fiche d'organite, qui ne
 * monte qu'à mi-écran (décision du propriétaire, 08/12/2026), ou plus bas dans la page. On le
 * ramène au milieu de sa fiche, ou de l'écran (ADR 0092 : « l'écran défile tout seul jusqu'à lui,
 * une fois »), une seule fois par élément, pour ne pas reprendre la main au joueur qui fait
 * défiler. Un élément déjà entièrement visible ne fait rien bouger.
 */

/** Une fiche ou une fenêtre, reconnue à son rôle et non à son style. */
export const SHEET = '[role="dialog"]';

/** Le haut et le bas d'une boîte à l'écran. */
interface Box {
  readonly top: number;
  readonly bottom: number;
}

/**
 * La place que laissent à l'écran (haut de `height`) les barres qui ne défilent pas : les
 * compteurs en haut, les onglets en bas. Une barre dont le milieu est dans la moitié haute
 * repousse le haut, une autre remonte le bas ; une barre plus haute que la moitié de l'écran
 * (la colonne des onglets sur un grand écran) ne réduit rien. Un élément caché sous une barre
 * n'est pas visible.
 */
export function screenRoom(height: number, bars: readonly Box[]): Box {
  let top = 0;
  let bottom = height;
  for (const bar of bars) {
    if (bar.bottom - bar.top > height / 2) continue;
    if (bar.top + bar.bottom < height) top = Math.max(top, bar.bottom);
    else bottom = Math.min(bottom, bar.top);
  }
  return { top, bottom };
}

/** Ce qu'il faut d'un élément pour le ramener dans la vue de sa fiche. */
export interface Revealable {
  readonly closest: (selector: string) => { readonly getBoundingClientRect: () => Box } | null;
  readonly getBoundingClientRect: () => Box;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

/** Vrai si l'élément vient d'être ramené dans la vue de sa fiche, ou de l'écran (`screen`). */
export function revealTarget(element: Revealable, done: WeakSet<object>, screen: Box): boolean {
  if (done.has(element)) return false;
  done.add(element);
  const box = element.getBoundingClientRect();
  const room = element.closest(SHEET)?.getBoundingClientRect() ?? screen;
  if (box.top >= room.top && box.bottom <= room.bottom) return false;
  element.scrollIntoView({ block: "center" });
  return true;
}
