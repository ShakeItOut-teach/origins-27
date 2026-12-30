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
  const [ended, setEnded] = useState<readonly number[]>([]);
  const asking = useSyncExternalStore(store.subscribe, store.awaitsNews, store.awaitsNews);
  useEffect(
    () =>
      store.onEvents((events) => {
        const ends = events.flatMap((event) => (event.type === "contestEnded" ? [event.at] : []));
        if (ends.length > 0) setEnded(ends);
      }),
    [store],
  );
  const rank = ended.reduce<number | null>((last, at) => wonRank(state, at) ?? last, null);
  return {
    note: ended.length === 0 || asking ? null : { rank },
    close: () => {
      setEnded([]);
    },
  };
}
