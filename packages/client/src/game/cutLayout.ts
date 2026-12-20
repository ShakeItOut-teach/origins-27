/**
 * La mise en page de la coupe de l'océan (ADR 0143) : l'océan, un disque, déroulé autour de votre
 * cellule. En hauteur, la distance au centre du monde : la terre ferme en haut, les Abysses en
 * bas ; en largeur, le chemin le long de votre cercle, à droite et à gauche de vous. Près de vous,
 * une case garde sa vraie taille dans les deux sens : la règle mesure juste, et la case touchée est
 * la vraie case. Ce n'est qu'un dessin : rien ici ne change une règle de jeu.
 */
import { ZONE_COUNT, oceanRadius, zoneInner, zoneOpenDay } from "@o27/core";
import type { CSSProperties } from "react";

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Un point de la coupe, en cases : `u` le long de votre cercle, `r` la distance au centre. */
export interface PlanePoint {
  readonly u: number;
  readonly r: number;
}

/** Le déroulé : votre place sur le disque, et ce que la coupe montre de lui. */
export interface PlaneFrame {
  readonly r0: number;
  readonly theta0: number;
  readonly uMin: number;
  readonly uMax: number;
  readonly rTop: number;
  readonly rBottom: number;
}

export interface CutBand {
  /** 0 = les Abysses ; `ZONE_COUNT` = la terre ferme. */
  readonly zone: number;
  /** Son bord haut et son bord bas, en distance au centre (cases). */
  readonly rFrom: number;
  readonly rTo: number;
  /** La zone du joueur. */
  readonly mine: boolean;
  /** Au-dessus de la zone du joueur. */
  readonly above: boolean;
  /** Ouverte ce jour de saison. */
  readonly open: boolean;
}

/** Avant l'océan, la goutte : votre zone, et ce chemin de chaque côté de vous, en cases. */
export const DROP_HALF = 16;

const wrap = (angle: number): number => {
  const turn = 2 * Math.PI;
  const folded = (((angle + Math.PI) % turn) + turn) % turn;
  return folded - Math.PI;
};

const zoneOuter = (zone: number): number =>
  zone >= ZONE_COUNT ? zoneInner(ZONE_COUNT - 1) : zone === 0 ? oceanRadius() : zoneInner(zone - 1);

/** Le déroulé autour de votre case ; avant l'océan, la coupe n'est que votre zone. */
export function planeFrame(you: Point, zone: number, world: boolean): PlaneFrame {
  const r0 = Math.max(1, Math.hypot(you.x, you.y));
  const theta0 = Math.atan2(you.y, you.x);
  if (world)
    return { r0, theta0, uMin: -Math.PI * r0, uMax: Math.PI * r0, rTop: 0, rBottom: oceanRadius() };
  return {
    r0,
    theta0,
    uMin: -DROP_HALF,
    uMax: DROP_HALF,
    rTop: zoneInner(zone),
    rBottom: zoneOuter(zone),
  };
}

/** Une case de l'océan dans la coupe. Face au centre, ce qui est à votre droite est à droite. */
export function toPlane(frame: PlaneFrame, cell: Point): PlanePoint {
  const r = Math.hypot(cell.x, cell.y);
  return { u: frame.r0 * wrap(frame.theta0 - Math.atan2(cell.y, cell.x)), r };
}

/** L'inverse : la case de l'océan sous un point de la coupe. */
export function toCell(frame: PlaneFrame, point: PlanePoint): Point {
  const theta = frame.theta0 - point.u / frame.r0;
  return { x: Math.round(point.r * Math.cos(theta)), y: Math.round(point.r * Math.sin(theta)) };
}

/** La place d'un point dans la coupe, en points d'écran, pour `k` points par case. */
export function planePx(frame: PlaneFrame, k: number, point: PlanePoint): Point {
  return { x: (point.u - frame.uMin) * k, y: (point.r - frame.rTop) * k };
}

/** L'inverse : le point de la coupe sous un point de l'écran. */
export function pxPlane(frame: PlaneFrame, k: number, px: Point): PlanePoint {
  return { u: px.x / k + frame.uMin, r: px.y / k + frame.rTop };
}

/** La taille de toute la coupe, en points. */
export function planeSize(
  frame: PlaneFrame,
  k: number,
): { readonly width: number; readonly height: number } {
  return { width: (frame.uMax - frame.uMin) * k, height: (frame.rBottom - frame.rTop) * k };
}

/** Les zones de la coupe, de haut en bas, coupées à ce que la coupe montre. */
export function cutBands(frame: PlaneFrame, mine: number, day: number): CutBand[] {
  const bands: CutBand[] = [];
  for (let zone = ZONE_COUNT; zone >= 0; zone -= 1) {
    const rFrom = Math.max(frame.rTop, zone >= ZONE_COUNT ? 0 : zoneInner(zone));
    const rTo = Math.min(frame.rBottom, zoneOuter(zone));
    if (rTo <= rFrom) continue;
    const open = zone >= ZONE_COUNT || day >= zoneOpenDay(zone);
    bands.push({ zone, rFrom, rTo, mine: zone === mine, above: zone > mine, open });
  }
  return bands;
}

/** La zone à cette distance du centre. */
export function zoneAtR(bands: readonly CutBand[], r: number): number {
  const band = bands.find((entry) => r >= entry.rFrom && r < entry.rTo);
  return band?.zone ?? bands[bands.length - 1]?.zone ?? 0;
}

/**
 * L'écart, en cases, qu'une cible laisse autour d'elle : plus large de côté, où son étiquette
 * déborde, qu'en hauteur. Avec les reculs de `cutZoom.ts`, deux gravures (et deux noms, de près)
 * ne se touchent à aucun zoom.
 */
export const ROOM = { u: 6, r: 4.5 } as const;
/** Les ellipses où l'on cherche une place libre, en écarts, et les directions essayées sur chacune. */
const SEARCH = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8] as const;
const TURNS = 16;

/** `true` si ces deux points laissent l'écart entre eux. */
export function apart(one: PlanePoint, other: PlanePoint): boolean {
  return ((one.u - other.u) / ROOM.u) ** 2 + ((one.r - other.r) / ROOM.r) ** 2 >= 0.999;
}

interface Within {
  readonly rFrom: number;
  readonly rTo: number;
  readonly uMin: number;
  readonly uMax: number;
}

const inside = (spot: PlanePoint, within: Within): boolean =>
  spot.r >= within.rFrom + 1.5 &&
  spot.r <= within.rTo - 1.5 &&
  spot.u >= within.uMin + 2 &&
  spot.u <= within.uMax - 2;

/** La place libre la plus proche de ce point : loin de celles déjà prises, dans ces bords. */
function freeSpot(point: PlanePoint, used: readonly PlanePoint[], within: Within): PlanePoint {
  for (const ring of SEARCH) {
    for (let turn = 0; turn < (ring === 0 ? 1 : TURNS); turn += 1) {
      const angle = (turn / TURNS) * 2 * Math.PI - Math.PI / 2;
      const spot = {
        u: point.u + Math.cos(angle) * ring * ROOM.u,
        r: point.r + Math.sin(angle) * ring * ROOM.r,
      };
      if (inside(spot, within) && used.every((other) => apart(other, spot))) return spot;
    }
  }
  return point;
}

/**
 * La place des cibles sans case (lieux, proies), de la plus proche à la plus lointaine : la
 * première place libre autour de vous, dans votre zone, loin des cibles qui ont une case et des
 * autres.
 */
export function dropSpots(
  frame: PlaneFrame,
  taken: readonly PlanePoint[],
  count: number,
  zone: { readonly rFrom: number; readonly rTo: number } = {
    rFrom: frame.rTop,
    rTo: frame.rBottom,
  },
): PlanePoint[] {
  const within = { ...zone, uMin: frame.uMin, uMax: frame.uMax };
  const used = [{ u: 0, r: frame.r0 }, ...taken];
  const spots: PlanePoint[] = [];
  for (let index = 0; index < count; index += 1) {
    const spot = freeSpot({ u: 0, r: frame.r0 }, used, within);
    used.push(spot);
    spots.push(spot);
  }
  return spots;
}

/**
 * Deux cibles sur des cases voisines se cacheraient l'une l'autre : chacune, dans l'ordre, prend
 * la place libre la plus proche de sa case (et loin de vous). Elle reste dans son voisinage ; sa
 * fiche et ses coordonnées disent la vraie case.
 */
export function spreadOut(frame: PlaneFrame, points: readonly PlanePoint[]): PlanePoint[] {
  const used: PlanePoint[] = [{ u: 0, r: frame.r0 }];
  const open = { rFrom: frame.rTop, rTo: frame.rBottom, uMin: frame.uMin, uMax: frame.uMax };
  return points.map((point) => {
    const spot = freeSpot(point, used, open);
    used.push(spot);
    return spot;
  });
}

/** La place d'un point de la coupe, en style. */
export function spotStyle(spot: Point): CSSProperties {
  return { left: `${String(spot.x)}px`, top: `${String(spot.y)}px` };
}

export interface TripPath {
  /** Où en est le groupe, en points. */
  readonly x: number;
  readonly y: number;
  /** Le chemin entier, de la cellule à la cible : sa longueur en points et son angle en degrés. */
  readonly length: number;
  readonly angle: number;
}

/** Le chemin droit d'une sortie, et le point où en est le groupe (`reach` de 0 à 1). */
export function tripPath(from: Point, to: Point, reach: number): TripPath {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const part = Math.max(0, Math.min(1, reach));
  return {
    x: from.x + dx * part,
    y: from.y + dy * part,
    length: Math.hypot(dx, dy),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
