/**
 * La mise en page de la coupe de l'océan (ADR 0141) : les zones empilées, la terre ferme en haut,
 * les Abysses en bas, et votre zone deux fois plus haute que les autres. Ce n'est qu'un dessin :
 * la place d'une cible dans la coupe dit seulement son ordre de distance, le trajet vient de son
 * offre. Rien ici ne change une règle de jeu.
 */
import { ZONE_COUNT, zoneOpenDay } from "@o27/core";
import type { CSSProperties } from "react";

export interface CutBand {
  /** 0 = les Abysses ; `ZONE_COUNT` = la terre ferme. */
  readonly zone: number;
  readonly top: number;
  readonly height: number;
  /** La zone du joueur. */
  readonly mine: boolean;
  /** Au-dessus de la zone du joueur. */
  readonly above: boolean;
  /** Ouverte ce jour de saison. */
  readonly open: boolean;
}

export interface CutSpot {
  /** Part de la largeur, de 0 à 1. */
  readonly x: number;
  /** En points, depuis le haut de la zone du joueur. */
  readonly y: number;
}

/** Les mesures, en points : un téléphone, puis un écran large. */
const SIZES = {
  phone: { gap: 130, head: 320, foot: 220, other: 420, land: 420 },
  wide: { gap: 120, head: 300, foot: 200, other: 380, land: 380 },
} as const;

/** La colonne de gauche et celle de droite, et l'écart d'une cible à l'autre. */
const COLUMNS = { phone: [0.28, 0.72], wide: [0.3, 0.7] } as const;

const sizes = (wide: boolean) => (wide ? SIZES.wide : SIZES.phone);

/** La hauteur de la zone du joueur : sa carte du seuil en haut, puis ses cibles autour de lui. */
export function mineHeight(count: number, wide: boolean): number {
  const size = sizes(wide);
  const up = Math.ceil(count / 2);
  const down = Math.floor(count / 2);
  return size.head + (up + down + 1) * size.gap + size.foot;
}

/** Où est le joueur dans sa zone. */
export function youSpot(count: number, wide: boolean): CutSpot {
  const size = sizes(wide);
  return { x: 0.5, y: size.head + (Math.ceil(count / 2) + 0.5) * size.gap };
}

/**
 * La place des cibles, de la plus proche à la plus lointaine : en alternance au-dessus et
 * au-dessous du joueur, à gauche puis à droite, de plus en plus loin de lui.
 */
export function cutSpots(count: number, wide: boolean): CutSpot[] {
  const size = sizes(wide);
  const you = youSpot(count, wide).y;
  const [left, right] = wide ? COLUMNS.wide : COLUMNS.phone;
  const spots: CutSpot[] = [];
  for (let index = 0; index < count; index += 1) {
    const ring = Math.floor(index / 2) + 1;
    const up = index % 2 === 0;
    spots.push({
      x: (index + ring) % 2 === 0 ? left : right,
      y: you + (up ? -ring : ring) * size.gap,
    });
  }
  return spots;
}

/**
 * Les zones de la coupe, de haut en bas. Avant l'océan, la coupe n'est que la zone du joueur (la
 * goutte) ; l'océan ouvert, elle s'étend à toutes les zones et à la terre ferme.
 */
export function cutBands(
  mine: number,
  day: number,
  options: { readonly world: boolean; readonly wide: boolean; readonly count: number },
): CutBand[] {
  const size = sizes(options.wide);
  const zones = options.world
    ? Array.from({ length: ZONE_COUNT + 1 }, (_, index) => ZONE_COUNT - index)
    : [mine];
  const bands: CutBand[] = [];
  let top = 0;
  for (const zone of zones) {
    const height =
      zone === mine
        ? mineHeight(options.count, options.wide)
        : zone === ZONE_COUNT
          ? size.land
          : size.other;
    const open = zone >= ZONE_COUNT || day >= zoneOpenDay(zone);
    bands.push({ zone, top, height, mine: zone === mine, above: zone > mine, open });
    top += height;
  }
  return bands;
}

/** La hauteur de toute la coupe. */
export function cutHeight(bands: readonly CutBand[]): number {
  const last = bands[bands.length - 1];
  return last === undefined ? 0 : last.top + last.height;
}

/** La zone que l'on regarde, d'après le milieu de l'écran. */
export function zoneAtY(bands: readonly CutBand[], y: number): number {
  const band = bands.find((entry) => y >= entry.top && y < entry.top + entry.height);
  return band?.zone ?? bands[bands.length - 1]?.zone ?? 0;
}

/** La place d'un point de la zone, en style : une part de la largeur, une hauteur en points. */
export function spotStyle(spot: CutSpot): CSSProperties {
  return { left: `${String(spot.x * 100)}%`, top: `${String(spot.y)}px` };
}

export interface TripPath {
  /** Où en est le groupe : une part de la largeur, une hauteur en points. */
  readonly x: number;
  readonly y: number;
  /** Le chemin entier, de la cellule à la cible : sa longueur en points et son angle en degrés. */
  readonly length: number;
  readonly angle: number;
}

/** Le chemin droit d'une sortie, et le point où en est le groupe (`reach` de 0 à 1). */
export function tripPath(from: CutSpot, to: CutSpot, reach: number, width: number): TripPath {
  const dx = (to.x - from.x) * width;
  const dy = to.y - from.y;
  const part = Math.max(0, Math.min(1, reach));
  return {
    x: from.x + (to.x - from.x) * part,
    y: from.y + dy * part,
    length: Math.hypot(dx, dy),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
