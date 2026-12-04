import type { Graphics } from "pixi.js";
import { PLATE, blend } from "./plate";

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Les eaux riches : un lavis plus soutenu de bleu de Prusse, cerné d'un pointillé, comme les
 * hauts-fonds d'une carte marine. `place` met une case à l'écran ; `cell` est la taille d'une
 * case, en pixels.
 */
export function drawRichWaters(
  graphics: Graphics,
  waters: readonly (Point & { readonly radius: number })[],
  place: (x: number, y: number) => Point,
  cell: number,
): void {
  const wash = blend(PLATE.ground, PLATE.prussian, 0.34);
  for (const each of waters) {
    const water = { ...place(each.x, each.y), reach: each.radius * cell };
    graphics.circle(water.x, water.y, water.reach).fill({ color: wash, alpha: 0.45 });
    const dots = Math.max(12, Math.round(water.reach / 3));
    for (let index = 0; index < dots; index += 2) {
      const from = (index / dots) * Math.PI * 2;
      const to = ((index + 1) / dots) * Math.PI * 2;
      graphics
        .moveTo(water.x + Math.cos(from) * water.reach, water.y + Math.sin(from) * water.reach)
        .lineTo(water.x + Math.cos(to) * water.reach, water.y + Math.sin(to) * water.reach);
    }
    graphics.stroke({ color: PLATE.prussian, alpha: 0.7, width: 1.2 });
  }
}

/**
 * Le trajet en cours : un pointillé de la cellule jusqu'à la case visée. La cellule reste à sa
 * case jusqu'à l'arrivée ; le pointillé dit seulement où elle va. `place` met une case à l'écran.
 */
export function drawMovePath(
  graphics: Graphics,
  home: Point,
  cell: Point | null,
  place: (x: number, y: number) => Point,
): void {
  if (cell === null) return;
  const target = place(cell.x, cell.y);
  const length = Math.hypot(target.x - home.x, target.y - home.y);
  const dashes = Math.floor(length / 6);
  for (let index = 0; index < dashes; index += 2) {
    const from = index / dashes;
    const to = (index + 1) / dashes;
    graphics
      .moveTo(home.x + (target.x - home.x) * from, home.y + (target.y - home.y) * from)
      .lineTo(home.x + (target.x - home.x) * to, home.y + (target.y - home.y) * to);
  }
  graphics.stroke({ color: PLATE.prussian, alpha: 0.9, width: 1.6, cap: "round" });
}
