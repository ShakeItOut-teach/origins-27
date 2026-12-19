/**
 * La lame (ADR 0134) : où se posent les organites autour de la cellule. La lame est une grille de
 * 6 × 6 cases ; la cellule en prend les 4 × 4 du milieu, les organites se posent sur les 20 cases
 * du tour. Une case ne porte jamais deux organites, et jamais un organite ne se pose sur la
 * cellule : c'est la grille qui le garantit, pas le dessin.
 */
import type { OrganelleId } from "@o27/data";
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

/** Où chaque organite se pose : le numéro de sa case dans `SPOTS`. */
export type Layout = Readonly<Partial<Record<OrganelleId, number>>>;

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

const isSpot = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value < SPOTS.length;

/** La distance entre deux cases, en cases. */
function gap(a: Spot, b: Spot): number {
  return Math.hypot(a.col - b.col, a.row - b.row);
}

/** La case libre la plus proche de celle voulue ; elle-même si elle est libre. */
function nearestFree(wanted: number, taken: ReadonlySet<number>): number {
  const target = SPOTS[wanted] ?? { col: 0, row: 0 };
  let best = -1;
  SPOTS.forEach((spot, index) => {
    if (taken.has(index)) return;
    const bestSpot = SPOTS[best];
    if (bestSpot === undefined || gap(spot, target) < gap(bestSpot, target)) best = index;
  });
  return best;
}

/**
 * La disposition montrée : la place gardée de chaque organite quand elle est juste et libre, sinon
 * sa place d'origine, sinon la case libre la plus proche. Une valeur ancienne ou abîmée ne casse
 * rien ; deux organites ne finissent jamais sur la même case.
 */
export function settleLayout(ids: readonly Movable[], saved: Layout): Record<Movable, number> {
  const settled: Partial<Record<Movable, number>> = {};
  const taken = new Set<number>();
  for (const id of ids) {
    const spot = saved[id];
    if (isSpot(spot) && !taken.has(spot)) {
      settled[id] = spot;
      taken.add(spot);
    }
  }
  for (const id of ids) {
    if (settled[id] !== undefined) continue;
    const spot = nearestFree(DEFAULT_LAYOUT[id], taken);
    settled[id] = spot;
    taken.add(spot);
  }
  return settled as Record<Movable, number>;
}

/**
 * Pose un organite sur une case. Si un autre y était, ils échangent leurs places : jamais de
 * chevauchement.
 */
export function placeOn(
  layout: Readonly<Record<Movable, number>>,
  id: Movable,
  spot: number,
): Record<Movable, number> {
  const from = layout[id];
  if (!isSpot(spot) || from === spot) return { ...layout };
  const next: Record<Movable, number> = { ...layout, [id]: spot };
  for (const other of Object.keys(layout) as Movable[]) {
    if (other !== id && layout[other] === spot) next[other] = from;
  }
  return next;
}

/**
 * La case la plus proche d'un point de la lame, en cases depuis son coin en haut à gauche (le
 * centre de la première case est en 0,5 ; 0,5). Sert au glisser : le doigt lâché s'aimante.
 */
export function nearestSpot(col: number, row: number): number {
  let best = 0;
  SPOTS.forEach((spot, index) => {
    const here = { col: col - 0.5, row: row - 0.5 };
    const bestSpot = SPOTS[best] ?? spot;
    if (gap(spot, here) < gap(bestSpot, here)) best = index;
  });
  return best;
}

/** La case voisine sur le tour, au clavier : la suivante (1) ou la précédente (-1). */
export function stepSpot(spot: number, direction: 1 | -1): number {
  return (spot + direction + SPOTS.length) % SPOTS.length;
}

/** Les cases libres, pour les montrer en mode Arranger. */
export function freeSpots(layout: Readonly<Partial<Record<Movable, number>>>): number[] {
  const taken = new Set(Object.values(layout));
  return SPOTS.map((_, index) => index).filter((index) => !taken.has(index));
}

/** Les flèches du clavier, en mode Arranger : la case suivante, ou la précédente. */
const ARROWS: Readonly<Record<string, 1 | -1>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** Ce que fait le toucher d'un organite de la lame. */
export type SlideTouch =
  | { readonly kind: "open"; readonly id: Movable }
  | { readonly kind: "choose"; readonly id: Movable | null };

/**
 * Hors du mode Arranger, l'organite touché mène à sa page (ou ouvre sa fiche) ; en mode Arranger,
 * il est choisi, et le toucher de nouveau le lâche.
 */
export function slideTouch(editing: boolean, picked: Movable | null, id: Movable): SlideTouch {
  if (!editing) return { kind: "open", id };
  return { kind: "choose", id: picked === id ? null : id };
}

/**
 * La case où une flèche du clavier pose l'organite choisi ; `null` si la touche ne le déplace pas
 * (hors du mode Arranger, organite non choisi, autre touche).
 */
export function arrowSpot(
  key: string,
  editing: boolean,
  picked: Movable | null,
  id: Movable,
  layout: Readonly<Record<Movable, number>>,
): number | null {
  const direction = ARROWS[key];
  if (!editing || picked !== id || direction === undefined) return null;
  return stepSpot(layout[id], direction);
}
