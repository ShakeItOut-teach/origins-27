import type { Graphics } from "pixi.js";
import { PLATE } from "./plate";

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Les cellules en route : un trait part de la cellule du joueur vers sa cible, et trois grains
 * dorés tournent au bout, là où le groupe est arrivé. `reach` vaut 0 dans la cellule, 1 sur la
 * cible.
 */
export function drawTrails(
  graphics: Graphics,
  home: Point,
  trails: readonly (Point & { readonly reach: number })[],
  radius: number,
  t: number,
): void {
  for (const trail of trails) {
    const tipX = home.x + (trail.x - home.x) * trail.reach;
    const tipY = home.y + (trail.y - home.y) * trail.reach;
    graphics
      .moveTo(home.x, home.y)
      .lineTo(tipX, tipY)
      .stroke({ color: PLATE.bone, alpha: 0.4, width: 1.4, cap: "round" });
    for (let index = 0; index < 3; index++) {
      const angle = t * 2.4 + (index * Math.PI * 2) / 3;
      graphics
        .circle(
          tipX + Math.cos(angle) * Math.max(3, radius * 0.5),
          tipY + Math.sin(angle) * Math.max(3, radius * 0.5),
          Math.max(1.4, radius * 0.22),
        )
        .fill({ color: PLATE.gamboge, alpha: 0.95 });
    }
  }
}
