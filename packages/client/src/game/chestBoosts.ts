import type { GameEvent } from "@o27/core";
import { useEffect, useState } from "react";
import type { GameStore } from "./store";

export function boostsShownIn(events: readonly GameEvent[]): number {
  return events.reduce((sum, event) => {
    if (event.type === "heroChestOpened") return sum + event.boosts;
    return event.type === "rewardOpened" && !event.auto ? sum + event.loot.boosts : sum;
  }, 0);
}

export type ChestEvents = Pick<GameStore, "onEvents">;

export function useChestBoosts(store: ChestEvents): number {
  const [shown, setShown] = useState(0);
  useEffect(
    () =>
      store.onEvents((events) => {
        setShown((count) => count + boostsShownIn(events));
      }),
    [store],
  );
  return shown;
}
