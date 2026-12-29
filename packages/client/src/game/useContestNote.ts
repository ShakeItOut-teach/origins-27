import type { PlayerState } from "@o27/core";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { GameStore } from "./store";

type Chests = Pick<PlayerState, "chests">;

export function wonRank({ chests }: Chests, endedAt: number): number | null {
  return chests.find(({ kind, at }) => kind === "contest" && at === endedAt)?.level ?? null;
}

export function useContestNote(
  store: Pick<GameStore, "subscribe" | "onEvents" | "awaitsNews">,
  state: Chests,
) {
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const asking = useSyncExternalStore(store.subscribe, store.awaitsNews, store.awaitsNews);
  useEffect(
    () =>
      store.onEvents((events) => {
        for (const event of events) if (event.type === "contestEnded") setEndedAt(event.at);
      }),
    [store],
  );
  return {
    note: endedAt === null || asking ? null : { rank: wonRank(state, endedAt) },
    close: () => {
      setEndedAt(null);
    },
  };
}
