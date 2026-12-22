/**
 * Les grands chasseurs du Cambrien, dessinés d'après le réel et tracés à la plume : des traits
 * fins, presque pas d'aplats. Seul le prédateur reste dessiné ici (la cellule l'affiche) ; le
 * reste de la vie de l'océan est fait de gravures sur la coupe (ADR 0143).
 *
 * Le trait est couleur d'os, la couleur n'est qu'un lavis, et rien ne brille : pas de halo
 * autour des êtres vivants.
 */
import type { Graphics } from "pixi.js";
import { hsl } from "./plate";

interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Le contour d'une ellipse tournée, en points. */
function ellipse(spot: Spot, rx: number, ry: number, angle: number, steps = 20): number[] {
  const points: number[] = [];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let index = 0; index < steps; index++) {
    const a = (index / steps) * Math.PI * 2;
    const px = Math.cos(a) * rx;
    const py = Math.sin(a) * ry;
    points.push(spot.x + px * cos - py * sin, spot.y + px * sin + py * cos);
  }
  return points;
}

/** Un point placé dans le repère tourné d'un organisme. */
function turned(spot: Spot, angle: number, px: number, py: number): Spot {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: spot.x + px * cos - py * sin, y: spot.y + px * sin + py * cos };
}

/**
 * Un prédateur du Cambrien : Ottoia (un ver à trompe), Opabinia (cinq yeux, une trompe à
 * pince) ou Anomalocaris (deux grands appendices, des nageoires en rang).
 */
export function drawPredator(
  g: Graphics,
  spot: Spot,
  size: number,
  level: number,
  alpha: number,
  t: number,
  seed: number,
  hue = 339,
): void {
  // La garance, la teinte du danger : en trait clair, et en lavis sombre pour la chair.
  const blood = hsl(hue, 0.52, 0.72);
  const flesh = hsl(hue, 0.4, 0.3);
  if (size < 5) {
    g.poly([
      spot.x,
      spot.y - size,
      spot.x + size * 0.85,
      spot.y,
      spot.x,
      spot.y + size,
      spot.x - size * 0.85,
      spot.y,
    ]).fill({ color: blood, alpha });
    return;
  }
  const angle = seed * Math.PI * 2 + Math.sin(t * 0.5 + seed * 20) * 0.2;
  const line = Math.max(1, size * 0.08);
  const sway = Math.sin(t * 2 + seed * 10);
  // Le relief : l'ombre portée du chasseur, allongée comme lui, à l'opposé de la lumière.
  g.poly(
    ellipse({ x: spot.x + size * 0.2, y: spot.y + size * 0.26 }, size * 1.25, size * 0.55, angle),
  ).fill({ color: 0x000000, alpha: alpha * 0.5 });

  if (level === 0) {
    // Ottoia : un ver annelé qui ondule, sa trompe épineuse projetée en avant.
    const points: Spot[] = [];
    for (let index = 0; index <= 10; index++) {
      const along = (index / 10 - 0.5) * size * 2.2;
      points.push(turned(spot, angle, along, Math.sin(index * 0.8 + t * 2) * size * 0.28));
    }
    const first = points[0] ?? spot;
    g.moveTo(first.x, first.y);
    for (const point of points.slice(1)) g.lineTo(point.x, point.y);
    g.stroke({ color: flesh, alpha, width: size * 0.5, cap: "round", join: "round" });
    g.moveTo(first.x, first.y);
    for (const point of points.slice(1)) g.lineTo(point.x, point.y);
    g.stroke({ color: blood, alpha: alpha * 0.9, width: line, cap: "round", join: "round" });
    const mouth = points[points.length - 1] ?? spot;
    for (let index = -2; index <= 2; index++) {
      const a = angle + index * 0.35;
      g.moveTo(mouth.x, mouth.y).lineTo(
        mouth.x + Math.cos(a) * size * 0.5,
        mouth.y + Math.sin(a) * size * 0.5,
      );
    }
    g.stroke({ color: blood, alpha, width: line * 0.8 });
    return;
  }

  // Opabinia et Anomalocaris : un corps segmenté bordé de lobes qui battent.
  const long = level === 1 ? 1.25 : 1.5;
  const lobes = level === 1 ? 6 : 9;
  for (let index = 0; index < lobes; index++) {
    const along = (index / (lobes - 1) - 0.55) * size * long * 1.5;
    const beat = Math.sin(t * 4 - index * 0.7) * 0.2;
    for (const side of [-1, 1]) {
      const root = turned(spot, angle, along, side * size * 0.3);
      const end = turned(spot, angle, along - size * 0.25, side * size * (0.85 + beat));
      g.moveTo(root.x, root.y).lineTo(end.x, end.y);
    }
  }
  g.stroke({ color: blood, alpha: alpha * 0.75, width: line });
  g.poly(ellipse(spot, size * long, size * 0.38, angle, 18))
    .fill({ color: flesh, alpha: alpha * 0.85 })
    .stroke({ color: blood, alpha, width: line });
  // La queue en éventail.
  const tail = turned(spot, angle, -size * long, 0);
  for (const side of [-1, 0, 1]) {
    const end = turned(spot, angle, -size * (long + 0.55), side * size * 0.45);
    g.moveTo(tail.x, tail.y).lineTo(end.x, end.y);
  }
  g.stroke({ color: blood, alpha: alpha * 0.8, width: line });
  const head = turned(spot, angle, size * long, 0);
  if (level === 1) {
    // La trompe d'Opabinia, terminée par une pince, et ses cinq yeux.
    const bend = turned(spot, angle, size * (long + 0.6), size * 0.5 * sway);
    const claw = turned(spot, angle, size * (long + 1.05), size * 0.2 * sway);
    g.moveTo(head.x, head.y)
      .quadraticCurveTo(bend.x, bend.y, claw.x, claw.y)
      .stroke({ color: blood, alpha, width: line });
    for (const side of [-1, 1]) {
      const prong = turned(spot, angle, size * (long + 1.3), size * (0.2 * sway + side * 0.18));
      g.moveTo(claw.x, claw.y).lineTo(prong.x, prong.y);
    }
    g.stroke({ color: blood, alpha, width: line });
    for (let index = 0; index < 5; index++) {
      const eye = turned(spot, angle, size * (long - 0.28), (index - 2) * size * 0.14);
      g.circle(eye.x, eye.y, Math.max(0.9, size * 0.06)).fill({ color: blood, alpha });
    }
  } else {
    // Les deux grands appendices d'Anomalocaris, recourbés vers la proie, et ses yeux pédonculés.
    for (const side of [-1, 1]) {
      const root = turned(spot, angle, size * (long - 0.1), side * size * 0.18);
      const bend = turned(spot, angle, size * (long + 0.75), side * size * (0.7 + 0.1 * sway));
      const end = turned(spot, angle, size * (long + 0.85), side * size * 0.05);
      g.moveTo(root.x, root.y).quadraticCurveTo(bend.x, bend.y, end.x, end.y);
      const stalk = turned(spot, angle, size * (long - 0.35), side * size * 0.62);
      const base = turned(spot, angle, size * (long - 0.35), side * size * 0.3);
      g.moveTo(base.x, base.y).lineTo(stalk.x, stalk.y);
    }
    g.stroke({ color: blood, alpha, width: line * 1.3, cap: "round" });
    for (const side of [-1, 1]) {
      const eye = turned(spot, angle, size * (long - 0.35), side * size * 0.66);
      g.circle(eye.x, eye.y, Math.max(1.2, size * 0.1)).fill({ color: blood, alpha });
    }
  }
}
