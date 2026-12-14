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
  /**
   * Les cibles, en cases ; `reach` vaut 0 au départ, 1 sur la cible. Le départ est la cellule du
   * joueur, ou `from` pour le groupe d'un rival qui vient l'attaquer (ADR 0105).
   */
  readonly trails: readonly (Point & {
    readonly reach: number;
    readonly from?: Point;
    /** Un groupe du joueur : l'écran le dessine en silhouettes (ADR 0107), pas en grains. */
    readonly marching?: boolean;
  })[];
  /** Met une case à l'écran. */
  readonly place: (x: number, y: number) => Point;
  readonly radius: number;
  /** Le temps, en secondes, qui fait tourner les grains. */
  readonly t: number;
}

/**
 * Les cellules en route : un trait part de la cellule du joueur vers sa cible. Au bout, un groupe
 * de cellules filles est dessiné par l'écran, en silhouettes (ADR 0107) ; une récolte, elle, a
 * trois grains dorés qui tournent. Le groupe d'un rival qui vient attaquer
 * part de sa case vers la cellule du joueur, et ses grains sont couleur de l'ennemi.
 */
export function drawTrails(graphics: Graphics, view: TrailView): void {
  const { home, radius, t } = view;
  for (const each of view.trails) {
    const target = view.place(each.x, each.y);
    const start = each.from === undefined ? home : view.place(each.from.x, each.from.y);
    const grain = each.from === undefined ? PLATE.gamboge : PLATE.enemy;
    const tipX = start.x + (target.x - start.x) * each.reach;
    const tipY = start.y + (target.y - start.y) * each.reach;
    graphics
      .moveTo(start.x, start.y)
      .lineTo(tipX, tipY)
      .stroke({ color: PLATE.bone, alpha: 0.4, width: 1.4, cap: "round" });
    if (each.marching === true) continue;
    for (let index = 0; index < 3; index++) {
      const angle = t * 2.4 + (index * Math.PI * 2) / 3;
      graphics
        .circle(
          tipX + Math.cos(angle) * Math.max(3, radius * 0.5),
          tipY + Math.sin(angle) * Math.max(3, radius * 0.5),
          Math.max(1.4, radius * 0.22),
        )
        .fill({ color: grain, alpha: 0.95 });
    }
  }
}
