/**
 * Le bouton qu'un tuto montre peut être hors de vue : sous le bord d'une fiche d'organite, qui ne
 * monte qu'à mi-écran (décision du propriétaire, 08/12/2026), ou plus bas dans la page. On le
 * ramène au milieu de sa fiche, ou de l'écran (ADR 0092), une seule fois par élément, pour ne pas reprendre la main au joueur qui fait
 * défiler. Un élément déjà entièrement visible ne fait rien bouger.
 */

/** Une fiche ou une fenêtre, reconnue à son rôle et non à son style. */
export const SHEET = '[role="dialog"]';

export const SCROLLED = ".troops-view, .send-scroll";

export const FIXED_BARS = ".counters, .page-tabs, .tabbar";

/** Le haut et le bas d'une boîte à l'écran. */
export interface Box {
  readonly top: number;
  readonly bottom: number;
}

/** Une boîte à l'écran, de haut en bas et de gauche à droite. */
export interface Span extends Box {
  readonly left: number;
  readonly right: number;
}

/**
 * La place que laissent à l'écran (haut de `height`), au-dessus et au-dessous de `target`, les
 * barres qui ne défilent pas : les compteurs en haut, les onglets en bas. Seule compte une barre
 * qui passe au-dessus ou au-dessous de lui : la colonne des onglets, à gauche sur un grand écran,
 * ne réduit rien à côté d'elle. Une barre dont le milieu est dans la moitié haute repousse le
 * haut, une autre remonte le bas. Un élément caché sous une barre n'est pas visible.
 */
export function screenRoom(height: number, bars: readonly Span[], target: Span): Box {
  let top = 0;
  let bottom = height;
  for (const bar of bars) {
    if (bar.right <= target.left || target.right <= bar.left) continue;
    if (bar.top + bar.bottom < height) top = Math.max(top, bar.bottom);
    else bottom = Math.min(bottom, bar.top);
  }
  return { top, bottom };
}

export function roomOnScreen(target: Span): Box {
  const bars = [...document.querySelectorAll(FIXED_BARS)].map((bar) => bar.getBoundingClientRect());
  return screenRoom(window.innerHeight, bars, target);
}

export function fitsIn(room: Box, box: Box): boolean {
  return box.top >= room.top && box.bottom <= room.bottom;
}

/** Ce qu'il faut d'un élément pour le ramener dans la vue de sa fiche. */
export interface Revealable {
  readonly closest: (selector: string) => { readonly getBoundingClientRect: () => Box } | null;
  readonly getBoundingClientRect: () => Span;
  readonly scrollIntoView: (options: ScrollIntoViewOptions) => void;
}

const GUIDE_BELOW = ".rival, .cut-row";
const GUIDE_DEPTH = 43;

export function revealTarget(
  element: Revealable,
  done: WeakSet<object>,
  screen: (box: Span) => Box,
): boolean {
  if (done.has(element)) return false;
  done.add(element);
  if (element.closest(FIXED_BARS) !== null) return false;
  const box = element.getBoundingClientRect();
  const around = element.closest(SCROLLED) ?? element.closest(SHEET);
  const room = around?.getBoundingClientRect() ?? screen(box);
  const below = element.closest(GUIDE_BELOW) === null ? 0 : GUIDE_DEPTH;
  if (fitsIn(room, { top: box.top, bottom: box.bottom + below })) return false;
  element.scrollIntoView({ block: "center" });
  return true;
}
