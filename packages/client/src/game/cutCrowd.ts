/**
 * Tout l'océan, de loin (ADR 0143, le propriétaire le 20/12/2026 : « tout l'océan dezoomé ») : de
 * près, la coupe garde ses quelques cibles les plus proches ; dézoomée, elle montre tous les êtres
 * de l'océan, chacun à sa vraie case. Trop serrés pour se lire, ils se regroupent en un point qui
 * dit combien ils sont : aucun n'est retiré, et deux points ne se touchent jamais.
 */
import { oceanRivals, playerCell, reachableDeposits, reachablePredators } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { toPlane } from "./cutLayout";
import type { PlaneFrame, PlanePoint } from "./cutLayout";
import type { CutPlaced } from "./cutScene";
import { sideOf } from "./cutTargets";
import type { CutShow, CutSide } from "./cutTargets";
import { MAP_LAYERS } from "./mapFilter";
import type { MapFilter, MapLayer } from "./mapFilter";

/** Un être de l'océan vu de loin : qui il est, et où. */
export interface Being {
  readonly id: string;
  readonly side: CutSide;
  readonly at: PlanePoint;
}

/** Un point de la coupe dézoomée : un être seul, ou plusieurs regroupés. */
export interface Crowd {
  readonly id: string;
  readonly at: PlanePoint;
  readonly count: number;
  /** Le camp de tous ; `null` s'ils sont de camps différents. */
  readonly side: CutSide | null;
}

/**
 * L'écart minimal entre deux points, en points d'écran : plus que la diagonale d'une pastille
 * regroupée (28 × 18), pour qu'aucune n'en touche une autre.
 */
export const CROWD_PX = 36;

/**
 * Votre cellule n'est jamais cachée ni touchée (goût du propriétaire) : de loin, son anneau fait
 * 56 points ; aucun point ne se pose à moins de son rayon, plus la demi-diagonale d'une pastille,
 * plus un peu d'air.
 */
export const YOU_CLEAR_PX = 50;

/** L'océan vu de loin ne bouge qu'à la minute : ses êtres avancent par pas, pas par image. */
const MINUTE_MS = 60_000;

/**
 * Ce qui déplace les êtres de l'océan vu de loin : la minute (qui porte aussi le jour), votre zone
 * et votre case, la coupe, ce qui est montré et les calques. L'état de la partie change quatre
 * fois par seconde (`TICK_MS`) ; entre deux minutes, la clé reste la même et rien n'est refait
 * (F-16). Le zoom, lui, ne refait que le regroupement (`ui/CutCrowd.tsx`).
 */
export function beingsKey(
  state: PlayerState,
  show: CutShow,
  filter: MapFilter,
  frame: PlaneFrame,
): string {
  const cell = playerCell(state);
  const where = [state.zone, cell.x, cell.y, frame.uMin, frame.rTop, frame.r0];
  const what = [show.prey, show.world, show.predators, ...MAP_LAYERS.map((layer) => filter[layer])];
  return [Math.floor(state.now / MINUTE_MS), ...where, ...what].map(String).join(":");
}

/** Une mémoire d'une seule valeur : elle n'est recalculée que quand sa clé change. */
export function keyMemo<T>(): (key: string, compute: () => T) => T {
  let last: { readonly key: string; readonly value: T } | null = null;
  return (key, compute) => {
    if (last?.key !== key) last = { key, value: compute() };
    return last.value;
  };
}

const shown = (filter: MapFilter, layer: MapLayer | null): boolean =>
  layer === null || filter[layer];

/**
 * Tous les êtres de l'océan, à leur case : rivaux, gisements, prédateurs (débloqués et montrés par
 * les calques), et ce qui n'a pas de case (lieux et proies de la goutte), à sa place sur la coupe.
 */
export function oceanBeings(
  state: PlayerState,
  show: CutShow,
  filter: MapFilter,
  frame: PlaneFrame,
  placed: readonly CutPlaced[],
): Being[] {
  const loose = placed.filter(({ target }) => target.kind === "place" || target.kind === "prey");
  const found: Being[] = loose.map(({ target, at }) => ({ id: target.id, side: "pve", at }));
  if (!show.world) return found;
  for (const rival of oceanRivals(state)) {
    const side = sideOf(state, rival);
    if (shown(filter, side === "ally" ? "allies" : "rivals")) {
      found.push({ id: rival.id, side, at: toPlane(frame, rival) });
    }
  }
  if (filter.deposits) {
    for (const deposit of reachableDeposits(state)) {
      found.push({ id: deposit.id, side: "pve", at: toPlane(frame, deposit) });
    }
  }
  if (show.predators) {
    for (const predator of reachablePredators(state)) {
      found.push({ id: predator.id, side: "pve", at: toPlane(frame, predator) });
    }
  }
  return found;
}

/**
 * Les points à dessiner à ce zoom (`k` points par case) : chaque être rejoint le premier point
 * déjà posé à moins de `CROWD_PX` de lui ; sinon il en pose un nouveau, là où il est. Les points
 * posés sont donc tous à `CROWD_PX` au moins les uns des autres. Une grille les retrouve vite.
 * Un être trop près de votre cellule est d'abord posé au bord de l'espace qu'elle garde.
 */
export function crowd(
  beings: readonly Being[],
  k: number,
  you: PlanePoint,
  px = CROWD_PX,
): Crowd[] {
  const reach = px / k;
  const clear = YOU_CLEAR_PX / k;
  const grid = new Map<string, number[]>();
  const points: { id: string; at: PlanePoint; count: number; side: CutSide | null }[] = [];
  const cellOf = (at: PlanePoint): [number, number] => [
    Math.floor(at.u / reach),
    Math.floor(at.r / reach),
  ];
  const nearPoint = (at: PlanePoint) => {
    const [gu, gr] = cellOf(at);
    for (let du = -1; du <= 1; du += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        for (const index of grid.get(`${String(gu + du)}:${String(gr + dr)}`) ?? []) {
          const point = points[index];
          if (point !== undefined && Math.hypot(point.at.u - at.u, point.at.r - at.r) < reach) {
            return point;
          }
        }
      }
    }
    return undefined;
  };
  for (const being of beings) {
    const at = awayFrom(you, being.at, clear);
    const near = nearPoint(at);
    if (near !== undefined) {
      near.count += 1;
      if (near.side !== being.side) near.side = null;
      continue;
    }
    const key = cellOf(at).map(String).join(":");
    grid.set(key, [...(grid.get(key) ?? []), points.length]);
    points.push({ id: being.id, at, count: 1, side: being.side });
  }
  return points;
}

/** Un point trop près de votre cellule, poussé au bord de l'espace qu'elle garde, dans sa direction. */
function awayFrom(you: PlanePoint, at: PlanePoint, clear: number): PlanePoint {
  const du = at.u - you.u;
  const dr = at.r - you.r;
  const far = Math.hypot(du, dr);
  if (far >= clear) return at;
  if (far === 0) return { u: you.u + clear, r: you.r };
  return { u: you.u + (du / far) * clear, r: you.r + (dr / far) * clear };
}
