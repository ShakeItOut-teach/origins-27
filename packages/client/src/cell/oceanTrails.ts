import type { Graphics } from "pixi.js";
import { PLATE } from "./plate";

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Ce qu'il faut pour dessiner les cellules en route. */
interface TrailView {
  /** La cellule du joueur, à l'écran. */
  readonly home: Point;
  /** Les cibles, en cases ; `reach` vaut 0 dans la cellule, 1 sur la cible. */
  readonly trails: readonly (Point & { readonly reach: number })[];
  /** Met une case à l'écran. */
  readonly place: (x: number, y: number) => Point;
  readonly radius: number;
  /** Le temps, en secondes, qui fait tourner les grains. */
  readonly t: number;
}

/**
 * Les cellules en route : un trait part de la cellule du joueur vers sa cible, et trois grains
 * dorés tournent au bout, là où le groupe est arrivé.
 */
export function drawTrails(graphics: Graphics, view: TrailView): void {
  const { home, radius, t } = view;
  for (const each of view.trails) {
    const trail = { ...view.place(each.x, each.y), reach: each.reach };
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
