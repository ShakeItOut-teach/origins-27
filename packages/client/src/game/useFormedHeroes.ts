import type { PlayerState } from "@o27/core";
import { essencesOf } from "@o27/core/hero-page";
import type { HeroId } from "@o27/data";
import { useCallback, useEffect, useState } from "react";
import { gameOf, readParties, saveParties } from "./formedHeroes";
import type { SeenParties } from "./formedHeroes";
import { deviceShelf } from "./shelf";
import type { GameStore } from "./store";

export function useFormedHeroes(
  store: Pick<GameStore, "isReady">,
  state: PlayerState,
): readonly [HeroId | null, () => void] {
  const ready = store.isReady();
  const game = gameOf(state);
  const { formed } = essencesOf(state.heroes);
  const [seen, setSeen] = useState<SeenParties | null>(null);
  const known = seen?.game === game ? seen.heroes : null;
  useEffect(() => {
    if (!ready || known !== null) return;
    const first = { game, heroes: readParties(deviceShelf(), game) ?? formed };
    saveParties(deviceShelf(), first);
    setSeen(first);
  }, [ready, game, known, formed]);
  const hero = known === null ? null : (formed.find((one) => !known.includes(one)) ?? null);
  const done = useCallback(() => {
    if (hero === null || known === null) return;
    const next = { game, heroes: [...known, hero] };
    saveParties(deviceShelf(), next);
    setSeen(next);
  }, [game, hero, known]);
  return [hero, done];
}
