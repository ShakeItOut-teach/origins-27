import type { GameEvent, OrderResult } from "@o27/core";
import type { Order } from "@o27/data";
import { lootOf } from "./chestLoot";
import type { ChestLoot } from "./chestLoot";

export interface TakenQuest {
  readonly loot: ChestLoot | null;
  readonly opened: readonly GameEvent[];
}

function heroChestsIn(events: readonly GameEvent[]): number {
  return events.reduce(
    (sum, event) => (event.type === "heroChestsEarned" ? sum + event.count : sum),
    0,
  );
}

export function takeQuest(send: (order: Order) => OrderResult, index: number): TakenQuest {
  const taken = send({ type: "claimQuest", index });
  if (!taken.ok) return { loot: null, opened: [] };
  const loot = lootOf(taken.events);
  const count = heroChestsIn(taken.events);
  if (count === 0) return { loot, opened: [] };
  const opening = send({ type: "openHeroChest", count });
  return { loot, opened: opening.ok ? opening.events : [] };
}
