import type { GameEvent } from "@o27/core";
import { lootOf } from "./chestLoot";
import type { ChestLoot } from "./chestLoot";
import type { SendOrder } from "./store";

export interface TakenQuest {
  readonly loot: ChestLoot | null;
  readonly opened: readonly GameEvent[];
}

function heroChestsIn(events: readonly GameEvent[]): number {
  const own = events.slice(events.findIndex((event) => event.type === "chestOpened"));
  return own.reduce(
    (sum, event) => (event.type === "heroChestsEarned" ? sum + event.count : sum),
    0,
  );
}

export function takeQuest(send: SendOrder, index: number): TakenQuest {
  const taken = send({ type: "claimQuest", index });
  if (!taken.ok) return { loot: null, opened: [] };
  const loot = lootOf(taken.events);
  const count = heroChestsIn(taken.events);
  if (count === 0 || taken.state.heroes.arrival > 0) return { loot, opened: [] };
  const opening = send({ type: "openHeroChest", count }, true);
  return { loot, opened: opening.ok ? opening.events : [] };
}
