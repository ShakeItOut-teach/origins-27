/**
 * Le cœur de la cellule : le noyau en médaillon (choix du propriétaire, ADR 0074). Le noyau
 * reste sombre, cerné d'un double filet gradué comme l'objectif du microscope ; une clairière
 * de cytoplasme l'entoure, pour qu'aucun dessin ne le cache.
 */
import type { Graphics } from "pixi.js";
import { BONE, WASH, castShadow, roundVolume } from "./engrave";
import { PLATE } from "./plate";

/** Les mesures du cœur, en part du rayon de la cellule. */
export const CORE = {
  /** Le rayon du noyau. */
  nucleus: 0.23,
  /** Les deux filets du médaillon, en part du rayon du noyau. */
  innerRing: 1.16,
  outerRing: 1.34,
  /** Les graduations : une longue toutes les quatre ; les courtes partent de ce rayon. */
  ticks: 48,
  shortTick: 1.22,
  /**
   * Le cytoplasme est fait de vésicules, de petites bulles vides (ADR 0095) : leur rayon, en part
   * de la taille du grain qu'elles remplacent.
   */
  vesicle: 2.24,
  /** La taille d'un grain du cytoplasme : au moins min, jusqu'à min + spread. */
  grain: { min: 0.004, spread: 0.007 },
  /**
   * Pas de vésicule plus près du centre : la clairière. Assez large pour que la plus grosse
   * vésicule ne touche pas le médaillon, même quand le noyau se balance (ADR 0095).
   */
  clearing: 0.4,
  /** Le lent balancement du noyau, sur chaque axe, en part du rayon de la cellule. */
  drift: 0.03,
  /** Les traits d'os : celui des vésicules et celui du double filet, en pixels. */
  stroke: { vesicle: 0.8, ring: 1.2 },
  /** Jusqu'où les organites s'écartent du centre. */
  spread: { x: 0.6, y: 0.56 },
  /** La Vacuole grossit avec son niveau, sans jamais dépasser le noyau. */
  vacuole: { from: 0.13, step: 0.006, max: 0.19 },
} as const;

/** Le rayon de la Vacuole, en part du rayon de la cellule. */
export function vacuoleScale(level: number): number {
  return Math.min(CORE.vacuole.max, CORE.vacuole.from + CORE.vacuole.step * level);
}

/** Un grain de cytoplasme se dessine-t-il ? Pas dans la clairière autour du noyau. */
export function grainShown(distance: number): boolean {
  return distance >= CORE.clearing;
}

/** Les graduations du médaillon : leurs angles, et où chacune commence (en part du noyau). */
export function medallionTicks(): readonly { readonly angle: number; readonly from: number }[] {
  return Array.from({ length: CORE.ticks }, (_, i) => ({
    angle: (i / CORE.ticks) * Math.PI * 2,
    from: i % 4 === 0 ? CORE.innerRing : CORE.shortTick,
  }));
}

/** Les graduations, calculées une fois : le dessin les relit à chaque image sans rien créer. */
const TICKS = medallionTicks();

/**
 * Ce que reçoit le dessin du noyau. Le dessin de la cellule garde un seul objet de ce type et le
 * remet à jour à chaque image : rien n'est créé (règle F-16).
 */
export interface CoreView {
  cx: number;
  cy: number;
  base: number;
  t: number;
  /** Le Noyau exprime-t-il une évolution ? */
  researching: boolean;
}

/** Le noyau en médaillon : sombre, cerné d'os, éclairé de l'intérieur, dans son double filet. */
export function drawNucleus(g: Graphics, view: CoreView): void {
  const { cx, cy, base, t, researching } = view;
  const nx = cx + base * CORE.drift * Math.sin(t * 0.5);
  const ny = cy + base * CORE.drift * Math.cos(t * 0.4);
  const nr = base * CORE.nucleus;
  // Le nucléole bat plus vite quand le Noyau exprime une évolution.
  const beat = researching ? 0.06 * Math.sin(t * 4) : 0.025 * Math.sin(t * 2.2);
  castShadow(g, nx, ny, nr, 0.7);
  g.circle(nx, ny, nr)
    .fill({ color: PLATE.ground, alpha: 0.85 })
    .stroke({ width: 2, color: BONE, alpha: 1 });
  g.circle(nx, ny, nr).fill({ color: WASH.madder, alpha: 0.42 });
  roundVolume(g, nx, ny, nr, 1);
  g.circle(nx, ny, nr * 0.9).stroke({ width: 1, color: BONE, alpha: 0.55 });
  pores(g, nx, ny, nr, t);
  chromatin(g, nx, ny, nr, t);
  g.circle(nx + nr * 0.22, ny - nr * 0.18, nr * (0.3 + beat)).fill({ color: BONE, alpha: 0.9 });
  drawMedallionRing(g, nx, ny, nr);
}

/** Le double filet et ses graduations, comme l'objectif du microscope. */
function drawMedallionRing(g: Graphics, nx: number, ny: number, nr: number): void {
  const ring = { width: CORE.stroke.ring, color: BONE, alpha: 0.85 };
  g.circle(nx, ny, nr * CORE.innerRing).stroke(ring);
  g.circle(nx, ny, nr * CORE.outerRing).stroke(ring);
  for (const tick of TICKS) {
    g.moveTo(
      nx + Math.cos(tick.angle) * nr * tick.from,
      ny + Math.sin(tick.angle) * nr * tick.from,
    ).lineTo(
      nx + Math.cos(tick.angle) * nr * CORE.outerRing,
      ny + Math.sin(tick.angle) * nr * CORE.outerRing,
    );
  }
  g.stroke({ width: 0.9, color: BONE, alpha: 0.6 });
}

/** Les pores de l'enveloppe. */
function pores(g: Graphics, nx: number, ny: number, nr: number, t: number): void {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.05;
    g.circle(
      nx + Math.cos(a) * nr * 0.94,
      ny + Math.sin(a) * nr * 0.94,
      Math.max(1, nr * 0.045),
    ).fill({ color: BONE, alpha: 0.85 });
  }
}

/** La chromatine : des filaments emmêlés qui bougent à peine. */
function chromatin(g: Graphics, nx: number, ny: number, nr: number, t: number): void {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.4 + 0.2 * Math.sin(t * 0.3 + i);
    g.moveTo(nx + Math.cos(a) * nr * 0.65, ny + Math.sin(a) * nr * 0.65).bezierCurveTo(
      nx + Math.cos(a + 0.9) * nr * 0.2,
      ny + Math.sin(a + 0.9) * nr * 0.75,
      nx + Math.cos(a + 1.4) * nr * 0.7,
      ny + Math.sin(a + 1.4) * nr * 0.1,
      nx + Math.cos(a + 2.2) * nr * 0.6,
      ny + Math.sin(a + 2.2) * nr * 0.6,
    );
  }
  g.stroke({ width: 1.1, color: BONE, alpha: 0.75 });
}
