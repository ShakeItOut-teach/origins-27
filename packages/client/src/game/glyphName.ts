/**
 * Le nom d'une icône sans texte (ADR 0089) : on le lit en gardant le doigt dessus. Les lecteurs
 * d'écran le disent toujours, par l'étiquette du bouton ; ici, seulement ce qui se voit.
 */

/** Le temps d'appui qui montre le nom, plutôt que d'ouvrir. */
export const NAME_PRESS_MS = 450;
/** Le nom reste lisible un moment après qu'on a levé le doigt. */
export const NAME_STAY_MS = 1200;
/** L'écart gardé avec le bord de l'écran. */
const EDGE = 8;

/**
 * Où poser le milieu de la bulle : au-dessus du bouton, sans sortir de l'écran. Une bulle plus
 * large que l'écran se pose au milieu.
 */
export function bubbleCenter(center: number, width: number, screen: number): number {
  const half = width / 2;
  if (width + 2 * EDGE >= screen) return screen / 2;
  return Math.min(Math.max(center, EDGE + half), screen - EDGE - half);
}

/** Un doigt qui a glissé de plus que ça fait défiler, il ne veut pas lire le nom. */
const SLIDE = 10;
export function slid(fromX: number, fromY: number, x: number, y: number): boolean {
  return Math.hypot(x - fromX, y - fromY) > SLIDE;
}

/** La place qu'il faut au-dessus d'un bouton pour y poser la bulle. */
const ROOM_ABOVE = 56;

/** La bulle se pose au-dessus du bouton ; sous lui s'il est trop près du haut de l'écran. */
export function bubbleBelow(buttonTop: number): boolean {
  return buttonTop < ROOM_ABOVE;
}

/**
 * Le toucher qui suit un appui long ne doit pas ouvrir : le joueur voulait lire le nom. Ce qui
 * reste vrai ensuite : rien, le toucher suivant ouvre de nouveau.
 */
export function clickAfterPress(held: boolean): {
  readonly blocked: boolean;
  readonly held: false;
} {
  return { blocked: held, held: false };
}
