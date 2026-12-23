import type { Loot } from "./rivals";
import type { Battle, GameEvent } from "./types";

export interface DefenderSide {
  readonly won: boolean;
  readonly at: number;
  readonly rival: string;
  readonly taken: Loot;
  readonly troopsLost: number;
  readonly battle: Battle;
}

export function duelDefenderEvent(side: DefenderSide): GameEvent {
  const { won, at, rival, taken, troopsLost, battle } = side;
  if (!won) return { type: "attackRepelled", at, rival, troopsLost, battle, versus: true };
  const { sugar, bricks, proteins } = taken;
  return {
    type: "attackSuffered",
    at,
    rival,
    sugar,
    bricks,
    proteins,
    troopsLost,
    battle,
    versus: true,
  };
}
