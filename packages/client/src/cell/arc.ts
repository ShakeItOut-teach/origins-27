/**
 * Un arc de cercle tracé point par point, sans jamais poser deux fois le même point.
 *
 * Pourquoi : dans PixiJS 8, `moveTo(début de l'arc)` puis `arc(…)` pose deux fois le premier
 * point. Le trait part alors d'un segment de longueur nulle : son épaisseur se calcule en
 * divisant par zéro et ne vaut plus un nombre. Sur ordinateur, la carte graphique jette ce
 * morceau ; sur beaucoup de téléphones, elle le tire jusqu'au coin en haut à gauche de la
 * planche. C'étaient les longs traits droits qui traversaient la cellule (retour du 13/12/2026).
 * Sans `moveTo`, `arc` repartirait du dernier point dessiné : il faut donc tracer l'arc soi-même.
 */
import type { Graphics } from "pixi.js";

/** Un arc : son centre, son rayon, et les angles où il commence et finit (en radians). */
export interface Arc {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly from: number;
  readonly to: number;
}

/** Les points d'un arc, de l'angle `from` à l'angle `to` (sens des aiguilles d'une montre). */
export function arcPoints({ x, y, radius, from, to }: Arc): number[] {
  const sweep = to - from;
  // Assez de points pour qu'on ne voie pas les facettes, comme PixiJS le fait lui-même.
  const steps = Math.max(
    6,
    Math.floor(6 * Math.cbrt(Math.max(radius, 0)) * (Math.abs(sweep) / Math.PI)),
  );
  const points: number[] = [];
  for (let step = 0; step <= steps; step++) {
    const angle = from + (sweep * step) / steps;
    points.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  return points;
}

/** Trace un arc dans le chemin en cours : un `moveTo` sur son premier point, puis des `lineTo`. */
export function traceArc(g: Pick<Graphics, "moveTo" | "lineTo">, arc: Arc): void {
  const points = arcPoints(arc);
  g.moveTo(points[0] ?? arc.x, points[1] ?? arc.y);
  for (let index = 2; index < points.length; index += 2) {
    g.lineTo(points[index] ?? arc.x, points[index + 1] ?? arc.y);
  }
}
