import type { Graphics } from "pixi.js";
import { HOME_FORM, drawOrganism } from "./oceanLife";
import { PLATE } from "./plate";

/**
 * La cellule du joueur sur l'océan : un repère de planche autour d'elle, toujours visible.
 * `radius` est la taille d'un organisme à ce niveau de zoom ; `t`, le temps en secondes.
 */
export function drawHomeMark(
  graphics: Graphics,
  home: { readonly x: number; readonly y: number },
  radius: number,
  hue: number,
  t: number,
): void {
  const light = PLATE.bone;
  const mine = Math.max(5, radius * 1.2);
  drawOrganism(graphics, home, mine, hue, 1, t, HOME_FORM);
  const ring = mine * 1.7 + 3 + Math.sin(t * 1.6) * 1.2;
  graphics.circle(home.x, home.y, ring).stroke({ color: light, alpha: 0.75, width: 1.2 });
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 2;
    graphics
      .moveTo(home.x + Math.cos(angle) * ring, home.y + Math.sin(angle) * ring)
      .lineTo(home.x + Math.cos(angle) * (ring + 6), home.y + Math.sin(angle) * (ring + 6))
      .stroke({ color: light, alpha: 0.75, width: 1.2 });
  }
}
