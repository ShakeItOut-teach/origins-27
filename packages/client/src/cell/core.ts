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
  /** Pas de grain de cytoplasme plus près du centre : la clairière. */
  clearing: 0.36,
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

/**
 * MAQUETTE (branche d'essai, ne va pas sur main) : la forme du noyau et le motif du cytoplasme,
 * lus dans « o27.maquette.coeur ». Les formes restent dans le double filet du médaillon.
 */
export type MockShape = "round" | "oval" | "lobed" | "bean" | "bilobed" | "flower";
export type MockPattern = "dots" | "scales" | "streaks" | "hatch" | "rings" | "waves";
export const MOCK: { shape: MockShape; pattern: MockPattern } = (() => {
  try {
    const raw = JSON.parse(globalThis.localStorage.getItem("o27.maquette.coeur") ?? "{}") as {
      shape?: MockShape;
      pattern?: MockPattern;
    };
    return { shape: raw.shape ?? "round", pattern: raw.pattern ?? "dots" };
  } catch {
    return { shape: "round", pattern: "dots" };
  }
})();

/** Le rayon du noyau dans la direction a, en part de son rayon rond. */
function shapeAt(a: number): number {
  switch (MOCK.shape) {
    case "oval":
      return 1 / Math.sqrt((Math.cos(a) / 1.14) ** 2 + (Math.sin(a) / 0.76) ** 2);
    case "lobed":
      return 1 + 0.14 * Math.sin(3 * a + 0.6);
    case "bean": {
      const d = Math.atan2(Math.sin(a - 1.2), Math.cos(a - 1.2));
      return (1.06 - 0.42 * Math.exp(-(d * d) / 0.3)) * (1 + 0.08 * Math.cos(2 * a));
    }
    case "bilobed": {
      // Un ovale de Cassini : deux lobes et une taille fine.
      const c = Math.cos(2 * (a - 0.4));
      return (0.73 * Math.sqrt(c + Math.sqrt(c * c + 1.0736))) / 1.07;
    }
    case "flower":
      return 1 + 0.13 * Math.cos(5 * a);
    case "round":
      return 1;
  }
}

/** Le contour du noyau, en points. */
function outline(nx: number, ny: number, r: number): number[] {
  const points: number[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const k = shapeAt(a);
    points.push(nx + Math.cos(a) * r * k, ny + Math.sin(a) * r * k);
  }
  return points;
}

/** Le noyau en médaillon : sombre, cerné d'os, éclairé de l'intérieur, dans son double filet. */
export function drawNucleus(g: Graphics, view: CoreView): void {
  const { cx, cy, base, t, researching } = view;
  const nx = cx + base * 0.03 * Math.sin(t * 0.5);
  const ny = cy + base * 0.03 * Math.cos(t * 0.4);
  const nr = base * CORE.nucleus;
  // Le nucléole bat plus vite quand le Noyau exprime une évolution.
  const beat = researching ? 0.06 * Math.sin(t * 4) : 0.025 * Math.sin(t * 2.2);
  castShadow(g, nx, ny, nr, 0.7);
  g.poly(outline(nx, ny, nr))
    .fill({ color: PLATE.ground, alpha: 0.85 })
    .stroke({ width: 2, color: BONE, alpha: 1 });
  g.poly(outline(nx, ny, nr)).fill({ color: WASH.madder, alpha: 0.42 });
  roundVolume(g, nx, ny, nr * 0.95, 1);
  g.poly(outline(nx, ny, nr * 0.9)).stroke({ width: 1, color: BONE, alpha: 0.55 });
  pores(g, nx, ny, nr, t);
  chromatin(g, nx, ny, nr, t);
  g.circle(nx + nr * 0.22, ny - nr * 0.18, nr * (0.3 + beat)).fill({ color: BONE, alpha: 0.9 });
  drawMedallionRing(g, nx, ny, nr);
}

/** Le double filet et ses graduations, comme l'objectif du microscope. */
function drawMedallionRing(g: Graphics, nx: number, ny: number, nr: number): void {
  g.circle(nx, ny, nr * CORE.innerRing).stroke({ width: 1.2, color: BONE, alpha: 0.85 });
  g.circle(nx, ny, nr * CORE.outerRing).stroke({ width: 1.2, color: BONE, alpha: 0.85 });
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
      nx + Math.cos(a) * nr * 0.94 * shapeAt(a),
      ny + Math.sin(a) * nr * 0.94 * shapeAt(a),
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

/** MAQUETTE : un grain du cytoplasme, dessiné selon le motif choisi. */
export function drawGrain(
  g: Graphics,
  v: { cx: number; cy: number; base: number; angle: number; distance: number; r: number },
): void {
  const { angle } = v;
  const gx = v.cx + Math.cos(angle) * v.base * v.distance;
  const gy = v.cy + Math.sin(angle) * v.base * v.distance;
  const size = Math.max(0.7, v.base * v.r);
  const alpha = 0.3 + v.r * 40;
  const mark = size * 3.2;
  if (MOCK.pattern === "scales") {
    // Une écaille : un petit arc tourné vers le bord.
    g.arc(gx, gy, mark, angle - 1.1, angle + 1.1).stroke({ width: 0.9, color: BONE, alpha });
  } else if (MOCK.pattern === "streaks") {
    // Une strie : un trait couché dans le courant.
    const tx = -Math.sin(angle) * mark * 1.4;
    const ty = Math.cos(angle) * mark * 1.4;
    g.moveTo(gx - tx, gy - ty)
      .lineTo(gx + tx, gy + ty)
      .stroke({ width: 0.9, color: BONE, alpha });
  } else if (MOCK.pattern === "hatch") {
    // Une hachure de graveur : toujours le même angle.
    g.moveTo(gx - mark, gy + mark)
      .lineTo(gx + mark, gy - mark)
      .stroke({ width: 0.8, color: BONE, alpha });
  } else if (MOCK.pattern === "rings") {
    // Une vésicule : un petit cercle vide.
    g.circle(gx, gy, mark * 0.7).stroke({ width: 0.8, color: BONE, alpha });
  } else if (MOCK.pattern === "waves") {
    // Une onde : un petit trait ondulé, parallèle au bord.
    const tx = -Math.sin(angle);
    const ty = Math.cos(angle);
    const nx2 = Math.cos(angle);
    const ny2 = Math.sin(angle);
    g.moveTo(gx - tx * mark * 1.5, gy - ty * mark * 1.5)
      .quadraticCurveTo(
        gx - tx * mark * 0.75 + nx2 * mark * 0.8,
        gy - ty * mark * 0.75 + ny2 * mark * 0.8,
        gx,
        gy,
      )
      .quadraticCurveTo(
        gx + tx * mark * 0.75 - nx2 * mark * 0.8,
        gy + ty * mark * 0.75 - ny2 * mark * 0.8,
        gx + tx * mark * 1.5,
        gy + ty * mark * 1.5,
      )
      .stroke({ width: 0.8, color: BONE, alpha });
  } else {
    g.circle(gx, gy, size).fill({ color: BONE, alpha });
  }
}
