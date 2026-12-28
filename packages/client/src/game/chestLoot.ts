/**
 * Ce qu'un coffre a donné, lu dans les événements du moteur : un coffre gagné, le coffre d'une
 * quête, le cadeau d'alliance. Ressources en millionièmes d'unité, énergie et accélérateurs en
 * unités.
 */
import { MICRO } from "@o27/core";
import type { GameEvent, OrderResult } from "@o27/core";
import type { Order } from "@o27/data";

export interface ChestLoot {
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
  readonly energy: number;
  readonly boosts: number;
  readonly heroChests?: number;
}

export interface OpenedChests {
  readonly loot: ChestLoot;
  readonly count: number;
}

/** Ce que plusieurs coffres ont donné, mis ensemble (QV-09). */
export function addLoot(a: ChestLoot, b: ChestLoot): ChestLoot {
  const heroChests = (a.heroChests ?? 0) + (b.heroChests ?? 0);
  return {
    sugar: a.sugar + b.sugar,
    bricks: a.bricks + b.bricks,
    proteins: a.proteins + b.proteins,
    energy: a.energy + b.energy,
    boosts: a.boosts + b.boosts,
    ...(heroChests > 0 ? { heroChests } : {}),
  };
}

/**
 * Ouvre les `asked` coffres qui attendent, chacun par son propre ordre `openReward`, et rend ce
 * qu'ils ont donné ensemble ; s'arrête au premier refus, et le nombre ouvert. `null` si aucun ne s'est ouvert.
 */
export function openAllChests(
  send: (order: Order) => OrderResult,
  asked: number,
): OpenedChests | null {
  let total: ChestLoot | null = null;
  let count = 0;
  for (let left = asked; left > 0; left -= 1) {
    const result = send({ type: "openReward", index: 0 });
    const loot = result.ok ? lootOf(result.events) : null;
    if (loot === null) break;
    total = total === null ? loot : addLoot(total, loot);
    count += 1;
  }
  return total === null ? null : { loot: total, count };
}

/**
 * Les quêtes finies et oubliées que le moteur a changées en coffres au changement de jour
 * (QV-10) : seules elles donnent un coffre de quête ou de défi en attente.
 */
export function keptQuests(events: readonly GameEvent[]): number {
  return events.filter(
    (event) =>
      event.type === "chestEarned" && (event.kind === "quest" || event.kind === "challenge"),
  ).length;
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
