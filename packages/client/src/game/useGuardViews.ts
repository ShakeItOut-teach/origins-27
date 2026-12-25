import type { CheatViewRead } from "@o27/data";
import { useEffect, useState } from "react";
import { cheatOutcome, cheatViewOf } from "./cheat";
import type { CheatOutcome, CheatRequest } from "./cheat";
import type { Community, GameStats } from "./community";

export interface GuardViews {
  readonly stats: GameStats | null;
  readonly cheat: CheatViewRead | null;
  readonly decide: (request: CheatRequest) => Promise<CheatOutcome>;
}

export function useGuardViews(community: Community | null): GuardViews {
  const [stats, setStats] = useState<GameStats | null>(null);
  const [cheat, setCheat] = useState<CheatViewRead | null>(null);
  useEffect(() => {
    if (community === null) return;
    let alive = true;
    void community.stats().then((found) => {
      if (alive) setStats(found);
    });
    void community.cheat({}).then((found) => {
      if (alive) setCheat(cheatViewOf(found));
    });
    return () => {
      alive = false;
    };
  }, [community]);
  return {
    stats,
    cheat,
    decide: async (request) => {
      if (community === null) return "failed";
      const found = await community.cheat(request);
      setCheat((shown) => cheatViewOf(found) ?? shown);
      return cheatOutcome(found);
    },
  };
}
