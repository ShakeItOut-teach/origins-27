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

/*
 * La taille pour laquelle valent les listes qui suivent (`crowding`, `edgeSpot`, `CORE_CROWDING`) :
 * les pastilles gardent leur taille en pixels, la case suit l'écran. Elles sont écrites pour une
 * case de 40 px, celle des essais, et prouvées sans chevauchement de 40 à 82 px (47 px au
 * téléphone de 375 × 812, 55 px à l'ordinateur de 1280 × 800, 82 px à la tablette ; ui/SlideSheet.test.ts,
 * mesuré le 22/12/2026). Plus grande que 40 px, l'eau s'élargit : `crowding` ne sépare que ce qui
 * toucherait jusqu'à 55 px, `CORE_CROWDING` à 40 px seulement ; au-delà, une pastille se sépare
 * parfois sans toucher, jamais l'inverse. Sous 40 px (31 px au téléphone de 375 × 667 au palier
 * 9), les pastilles de la lame se touchent, avec ou sans ces listes (ADR 0152, décision 15) :
 * mis en ligne tel quel par décision du propriétaire (ADR 0152, décision 17), corrigé juste après
 * (plan docs/plans/2026-12-22-lame-petits-telephones.md, LP-01).
 */

const isCorner = (spot: Spot): boolean =>
  (spot.col === 0 || spot.col === SLIDE_SIZE - 1) &&
  (spot.row === 0 || spot.row === SLIDE_SIZE - 1);

/**
 * Une case d'une colonne de côté, sous la rangée du haut (coins du bas compris) : ses pastilles se
 * posent à côté de l'organite, vers la cellule, et la pastille d'un chantier s'y range en hauteur
 * (`--beside` de ui/SlideLayer.css, ADR 0152, décision 15).
 */
export function isBeside(spot: Spot): boolean {
  return (spot.col === 0 || spot.col === SLIDE_SIZE - 1) && spot.row > 0;
}

/**
 * Les cases voisines dont la file, au repos, occupe l'eau où se pose la pastille d'un chantier qui
 * réunit le minuteur et la file (ADR 0152, décision 15) : sous la rangée du haut, la case de la
 * colonne de côté, de la même moitié, juste dessous ; au-dessus de la rangée du bas, la case du
 * dessus du coin et ce coin-là (sa file se pose en biais, à la hauteur de la case du dessus) ; au
 * coin du bas, la case du dessus ; au-dessus d'un coin du bas, ce coin. Si l'une d'elles a une
 * file, la pastille se sépare en deux, comme avant : le minuteur et la file chacun à sa place.
 * Ailleurs, elle a toujours son eau.
 */
export function crowding(spot: Spot): Spot[] {
  const last = SLIDE_SIZE - 1;
  const side = spot.col < SLIDE_SIZE / 2 ? 0 : last;
  if (spot.row === 0) return [{ col: side, row: 1 }];
  if (spot.row === last - 1) return [{ col: spot.col, row: last }];
  if (spot.row !== last) return [];
  const above = { col: side, row: last - 1 };
  return isCorner(spot) ? [above] : [above, { col: side, row: last }];
}

/**
 * Au bout de la rangée du haut ou du bas (la deuxième case depuis un coin), la case de la colonne
 * de côté qui la borde, juste dessous ou juste dessus ; ailleurs, `null`. Si un organite s'y pose,
 * la pastille d'un chantier qui réunit le minuteur et la file ne peut pas être centrée sur son
 * organite : elle toucherait son anneau ; elle s'aligne sur le bord extérieur de sa case
 * (`is-edge`, ADR 0152, décision 15).
 */
export function edgeSpot(spot: Spot): Spot | null {
  const last = SLIDE_SIZE - 1;
  if (spot.row !== 0 && spot.row !== last) return null;
  if (spot.col !== 1 && spot.col !== last - 1) return null;
  return { col: spot.col === 1 ? 0 : last, row: spot.row === 0 ? 1 : last - 1 };
}

/**
 * Les cases dont la file, au repos, occupe l'eau sous la cellule où se pose la pastille réunie du
 * Noyau en chantier : la dernière case des colonnes de côté et les coins du bas, dont les files
 * se posent vers la cellule, à la même hauteur (`CoreRoom`, game/coreRoom.ts).
 */
export const CORE_CROWDING: readonly Spot[] = [
  { col: 0, row: SLIDE_SIZE - 2 },
  { col: SLIDE_SIZE - 1, row: SLIDE_SIZE - 2 },
  { col: 0, row: SLIDE_SIZE - 1 },
  { col: SLIDE_SIZE - 1, row: SLIDE_SIZE - 1 },
];

/** Deux cases sont-elles la même ? */
export function sameSpot(a: Spot, b: Spot): boolean {
  return a.col === b.col && a.row === b.row;
}

/** Les cases où sont posés ces organites, dans la disposition montrée. */
export function placedSpots(
  ids: readonly Movable[],
  layout: Readonly<Partial<Record<Movable, number>>>,
): Spot[] {
  return ids.flatMap((id) => {
    const spot = SPOTS[layout[id] ?? -1];
    return spot === undefined ? [] : [spot];
  });
}

/** Les cases des organites dont d'autres chantiers attendent : calculées une fois par lame. */
export function queuedSpots(
  slots: readonly { readonly id: Movable; readonly queued: number }[],
  layout: Readonly<Partial<Record<Movable, number>>>,
): Spot[] {
  return placedSpots(
    slots.filter((slot) => slot.queued > 0).map((slot) => slot.id),
    layout,
  );
}

const holds = (list: readonly Spot[], spot: Spot): boolean =>
  list.some((one) => sameSpot(one, spot));

/**
 * Sur cette case, la pastille d'un chantier peut-elle réunir le minuteur et la file ? Oui, sauf si
 * la file d'un voisin attend dans l'eau où elle se poserait (`crowding`, `queued` : les cases en
 * file).
 */
export function joinsAt(spot: Spot, queued: readonly Spot[]): boolean {
  return !crowding(spot).some((near) => holds(queued, near));
}

/**
 * La pastille réunie s'aligne-t-elle sur le bord extérieur de sa case ? Seulement au bout d'une
 * rangée, quand la case de la colonne de côté qui la borde est occupée (`edgeSpot`, `taken` : les
 * cases occupées).
 */
export function edgeAt(spot: Spot, taken: readonly Spot[]): boolean {
  const edge = edgeSpot(spot);
  return edge !== null && holds(taken, edge);
}

/**
 * La pastille du Noyau en chantier peut-elle réunir le minuteur et la file sous la cellule ? Oui,
 * sauf si la file d'un organite attend dans cette eau (`CORE_CROWDING`).
 */
export function coreJoins(queued: readonly Spot[]): boolean {
  return !CORE_CROWDING.some((near) => holds(queued, near));
}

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

/** Les flèches du clavier : la case suivante, ou la précédente (ADR 0150). */
const ARROWS: Readonly<Record<string, 1 | -1>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowDown: 1,
};

/** Les mêmes flèches, annoncées au lecteur d'écran par l'organite qui se déplace (G-19). */
export const ARROW_KEYS = Object.keys(ARROWS).join(" ");

/** Ce que fait le toucher d'un organite de la lame. */
export type SlideTouch =
  | { readonly kind: "open"; readonly id: Movable }
  | { readonly kind: "choose"; readonly id: Movable | null };

/**
 * L'organite touché mène à sa page (ou ouvre sa fiche) ; pendant que les couleurs se règlent
 * (`choosing`), il est choisi, et le toucher de nouveau le lâche.
 */
export function slideTouch(choosing: boolean, picked: Movable | null, id: Movable): SlideTouch {
  if (!choosing) return { kind: "open", id };
  return { kind: "choose", id: picked === id ? null : id };
}

/**
 * La case où une flèche du clavier pose l'organite qui a le focus : le chemin sans glisser
 * (G-19). `null` si la touche ne le déplace pas (avant son palier, autre touche).
 */
export function arrowSpot(
  key: string,
  movable: boolean,
  id: Movable,
  layout: Readonly<Record<Movable, number>>,
): number | null {
  const direction = ARROWS[key];
  if (!movable || direction === undefined) return null;
  return stepSpot(layout[id], direction);
}
