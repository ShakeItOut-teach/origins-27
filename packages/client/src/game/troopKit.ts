/**
 * La boîte à outils des silhouettes des cellules filles (ADR 0107, charte § 7 ; G-01, G-04, G-08).
 * Une silhouette est une liste de « morceaux » : un morceau fixe (le corps) ou un morceau qui
 * bouge (cils, flagelle, pattes, queue), avec son point d'attache. Mis bout à bout, les morceaux
 * donnent les couches que `ui/Glyph.tsx` grave ; les morceaux qui bougent font les icônes vivantes.
 */
import type { Layer } from "./engrave";

/** Ce que fait la cellule fille (d'après `STRONG_AGAINST`, `data/troops.ts`) : son lavis le dit. */
export type Role = "frappe" | "defend" | "file" | "porte" | "egal";
/** Sa façon d'avancer, comme son modèle vivant (choix 10A). */
export type Loco = "cils" | "fouet" | "ondule" | "rampe" | "bonds" | "marche" | "derive";
/** Ce que fait un morceau qui bouge. */
export type Motion =
  "beat" | "whip" | "tail" | "ripple" | "kick" | "legA" | "legB" | "spin" | "sway";

export interface Piece {
  readonly layers: readonly Layer[];
  readonly motion?: Motion;
  readonly origin?: readonly [number, number];
}

export interface TroopDrawing {
  readonly role: Role;
  /** Le rang, de 1 à 5 : l'étiquette de couleur au coin (choix 9A, 17A). */
  readonly rank: 1 | 2 | 3 | 4 | 5;
  readonly loco: Loco;
  readonly isHeavy?: true;
  readonly pieces: readonly Piece[];
}

/** Un morceau fixe. */
export const S = (...layers: Layer[]): Piece => ({ layers });
/** Un morceau qui bouge autour de `origin`. */
export const P = (
  motion: Motion,
  origin: readonly [number, number],
  ...layers: Layer[]
): Piece => ({
  layers,
  motion,
  origin,
});

/** Un nombre arrondi au centième, pour un chemin court. */
export const f = (n: number): string => String(Math.round(n * 100) / 100);
/** Une onde de `from` à `to` : un flagelle, une queue. `amp` : sa hauteur ; `halves` : ses demi-ondes. */
export function wave(
  from: readonly [number, number],
  to: readonly [number, number],
  amp: number,
  halves: number,
): string {
  const [x0, y0] = from;
  const [x1, y1] = to;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = -(y1 - y0) / len;
  const ny = (x1 - x0) / len;
  const dx = (x1 - x0) / halves;
  const dy = (y1 - y0) / halves;
  let d = `M${f(x0)} ${f(y0)}`;
  for (let i = 0; i < halves; i += 1) {
    const s = i % 2 === 0 ? 1 : -1;
    const mx = x0 + dx * (i + 0.5) + nx * amp * 2 * s;
    const my = y0 + dy * (i + 0.5) + ny * amp * 2 * s;
    d += `Q${f(mx)} ${f(my)} ${f(x0 + dx * (i + 1))} ${f(y0 + dy * (i + 1))}`;
  }
  return d;
}

/**
 * Des cils plantés sur une ellipse (`[cx, cy, rx, ry]`), de l'angle `a0` à `a1` (degrés ;
 * 0 = droite, 90 = bas), un tous les `step` degrés, longs de `len`.
 */
export function fringe(
  shape: readonly [number, number, number, number],
  arc: readonly [number, number],
  step: number,
  len: number,
): string {
  const [cx, cy, rx, ry] = shape;
  const [a0, a1] = arc;
  const out: string[] = [];
  for (let a = a0; a <= a1 + 0.01; a += step) {
    const t = (a * Math.PI) / 180;
    const x = cx + rx * Math.cos(t);
    const y = cy + ry * Math.sin(t);
    const nx = Math.cos(t) / rx;
    const ny = Math.sin(t) / ry;
    const n = Math.hypot(nx, ny);
    out.push(`M${f(x)} ${f(y)}l${f((nx / n) * len)} ${f((ny / n) * len)}`);
  }
  return out.join("");
}

/** Le reflet d'un chemin absolu (M, L, C, Q seulement) de l'autre côté de y = 24. */
export function flip(d: string): string {
  let i = 0;
  return d.replace(/-?\d*\.?\d+/g, (n) => {
    i += 1;
    return i % 2 === 0 ? f(48 - Number(n)) : n;
  });
}

/** Des traits en travers d'une forme : stries, segments, bandes. */
export function bars(xs: readonly number[], y0: number, y1: number, bow = 1): string {
  return xs
    .map((x) => `M${f(x)} ${f(y0)}Q${f(x - bow)} ${f((y0 + y1) / 2)} ${f(x)} ${f(y1)}`)
    .join("");
}
