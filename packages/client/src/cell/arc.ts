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

/** Les points d'un arc, de l'angle `from` à l'angle `to` (en radians, sens des aiguilles). */
export function arcPoints(
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
): number[] {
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
export function traceArc(
  g: Pick<Graphics, "moveTo" | "lineTo">,
  x: number,
  y: number,
  radius: number,
  from: number,
  to: number,
): void {
  const points = arcPoints(x, y, radius, from, to);
  g.moveTo(points[0] ?? x, points[1] ?? y);
  for (let index = 2; index < points.length; index += 2) {
    g.lineTo(points[index] ?? x, points[index + 1] ?? y);
  }
}
