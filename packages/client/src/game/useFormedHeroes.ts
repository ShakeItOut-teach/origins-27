import type { PlayerState } from "@o27/core";
import type { HeroId } from "@o27/data";
import { useCallback, useEffect, useState } from "react";
import { formedAway, gainedIn, ownedIn, readKnownHeroes, saveKnownHeroes } from "./formedHeroes";
import { deviceShelf } from "./shelf";
import type { GameStore } from "./store";

type Wanted = Pick<GameStore, "onEvents" | "isReady" | "getState">;

const union = (some: readonly HeroId[], more: readonly HeroId[]): readonly HeroId[] => {
  const added = more.filter((hero) => !some.includes(hero));
  return added.length === 0 ? some : [...some, ...added];
};

export function useFormedHeroes(
  store: Wanted,
  state: PlayerState,
): readonly [HeroId | null, () => void] {
  const [waiting, setWaiting] = useState<readonly HeroId[]>([]);
  const ready = store.isReady();
  useEffect(
    () =>
      store.onEvents((events) => {
        const { byFights, byChests } = gainedIn(events);
        if (byFights.length > 0) setWaiting((some) => union(some, byFights));
        if (byChests.length === 0) return;
        const now = store.getState();
        const known = readKnownHeroes(deviceShelf(), now);
        if (known !== null) saveKnownHeroes(deviceShelf(), now, union(known.heroes, byChests));
      }),
    [store],
  );
  const { owned } = state.heroes;
  const { reports } = state;
  useEffect(() => {
    if (!ready) return;
    const now = store.getState();
    const known = readKnownHeroes(deviceShelf(), now);
    const formed = known === null ? [] : formedAway(now, known);
    if (formed.length > 0) setWaiting((some) => union(some, formed));
    const met = ownedIn(now).filter((hero) => !formed.includes(hero) && !waiting.includes(hero));
    if (known === null || met.some((hero) => !known.heroes.includes(hero)))
      saveKnownHeroes(deviceShelf(), now, met);
  }, [ready, store, owned, reports, waiting]);
  const first = waiting.find((hero) => owned[hero] !== undefined) ?? null;
  const seen = useCallback(() => {
    if (first === null) return;
    const now = store.getState();
    const known = readKnownHeroes(deviceShelf(), now)?.heroes ?? [];
    saveKnownHeroes(deviceShelf(), now, union(known, [first]));
    setWaiting((some) => some.filter((hero) => hero !== first));
  }, [store, first]);
  return [first, seen];
}
