/**
 * Les icônes vivantes du Centrosome (ADR 0107, choix 12A) : chacune bat doucement de ses cils, de
 * son fouet ou de ses pattes, sans se suivre ; celle qu'on a choisie nage pour de bon. Celles qui
 * attendent leurs gènes restent immobiles.
 */
import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { troopLook } from "./glyphsTroops";

/** Immobile ; un seul morceau qui bat ; tout le corps qui nage. */
export type Alive = "still" | "calm" | "swim";

/** Au plus 12 choses qui bougent à la fois hors de la planche (charte G-54). */
export const MOVING_MAX = 12;

/** Le décalage de chaque cellule fille dans son battement : deux voisines ne battent pas ensemble. */
export function troopDelay(id: TroopId): number {
  const index = TROOP_IDS.indexOf(id);
  return -Math.round(((index * 0.37) % 1.6) * 100) / 100;
}

/** Ce qui bouge dans une icône : ses morceaux qui battent, et le corps entier s'il nage. */
export function movingThings(id: TroopId, alive: Alive): number {
  if (alive === "still") return 0;
  const beating = troopLook(id).parts.filter((part) => part.motion !== undefined).length;
  // Au repos, un seul morceau bat par icône (la seconde rangée de pattes attend).
  if (alive === "calm") return Math.min(1, beating);
  return beating + 1;
}

/**
 * Qui vit au Centrosome : celle qu'on a choisie nage, puis les autres qu'on peut faire naître
 * battent, dans l'ordre de la liste, tant qu'on reste sous `MOVING_MAX` choses qui bougent.
 */
export function livingTroops(
  open: readonly TroopId[],
  picked: TroopId | null,
): ReadonlyMap<TroopId, Alive> {
  const alive = new Map<TroopId, Alive>();
  let moving = 0;
  if (picked !== null && open.includes(picked)) {
    alive.set(picked, "swim");
    moving += movingThings(picked, "swim");
  }
  for (const id of open) {
    if (alive.has(id)) continue;
    const cost = movingThings(id, "calm");
    if (moving + cost > MOVING_MAX) break;
    alive.set(id, "calm");
    moving += cost;
  }
  return alive;
}
