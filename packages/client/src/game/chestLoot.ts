/**
 * Ce qu'un coffre a donné, lu dans les événements du moteur : un coffre gagné, le coffre d'une
 * quête, le cadeau d'alliance. Ressources en millionièmes d'unité, énergie et accélérateurs en
 * unités.
 */
import { MICRO } from "@o27/core";
import type { GameEvent } from "@o27/core";

export interface ChestLoot {
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  readonly energy: number;
  readonly boosts: number;
}

/** Le contenu du premier coffre ouvert parmi ces événements ; `null` s'il n'y en a pas. */
export function lootOf(events: readonly GameEvent[]): ChestLoot | null {
  for (const event of events) {
    if (event.type === "rewardOpened") return event.loot;
    if (event.type === "allianceGift") return { ...event.loot, energy: event.energy, boosts: 0 };
    if (event.type === "chestOpened") {
      return {
        sugar: (event.loot.sugar ?? 0) * MICRO,
        bricks: (event.loot.bricks ?? 0) * MICRO,
        proteins: (event.loot.proteins ?? 0) * MICRO,
        energy: event.loot.energy ?? 0,
        boosts: 0,
      };
    }
  }
  return null;
}
