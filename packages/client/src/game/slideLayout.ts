/**
 * La lame (ADR 0134) : où se posent les organites autour de la cellule. La lame est une grille de
 * 6 × 6 cases ; la cellule en prend les 4 × 4 du milieu, les organites se posent sur les 20 cases
 * du tour. Une case ne porte jamais deux organites, et jamais un organite ne se pose sur la
 * cellule : c'est la grille qui le garantit, pas le dessin.
 */
import { RING_ORDER } from "../cell/slots";

/** Les cases de la lame, de côté. */
export const SLIDE_SIZE = 6;

/** Une case du tour : sa colonne et sa rangée, de 0 à 5. */
export interface Spot {
  readonly col: number;
  readonly row: number;
}

/** Les 20 cases du tour, dans le sens des aiguilles d'une montre, depuis le coin en haut à gauche. */
export const SPOTS: readonly Spot[] = (() => {
  const last = SLIDE_SIZE - 1;
  const ring: Spot[] = [];
  for (let col = 0; col < last; col++) ring.push({ col, row: 0 });
  for (let row = 0; row < last; row++) ring.push({ col: last, row });
  for (let col = last; col > 0; col--) ring.push({ col, row: last });
  for (let row = last; row > 0; row--) ring.push({ col: 0, row });
  return ring;
})();

/** Les organites qui se déplacent : tous, sauf le Noyau, qui reste au cœur de la cellule. */
export type Movable = (typeof RING_ORDER)[number];

const isCorner = (spot: Spot): boolean =>
  (spot.col === 0 || spot.col === SLIDE_SIZE - 1) &&
  (spot.row === 0 || spot.row === SLIDE_SIZE - 1);

/**
 * La place d'origine de chaque organite : les cases du tour hors des coins, dans le sens des
 * aiguilles d'une montre depuis le bas à gauche, l'ordre des médaillons d'avant (`RING_ORDER`),
 * réparties à égale distance.
 */
export const DEFAULT_LAYOUT: Readonly<Record<Movable, number>> = (() => {
  const sides = SPOTS.map((spot, index) => ({ spot, index })).filter(({ spot }) => !isCorner(spot));
  // Depuis la case du côté gauche la plus basse, en montant : le bas à gauche de la cellule.
  const start = sides.findIndex(({ spot }) => spot.col === 0 && spot.row === SLIDE_SIZE - 2);
  const turn = [...sides.slice(start), ...sides.slice(0, start)];
  const step = turn.length / RING_ORDER.length;
  return Object.fromEntries(
    RING_ORDER.map((id, k) => [id, turn[Math.floor(k * step)]?.index ?? 0]),
  ) as Record<Movable, number>;
})();
