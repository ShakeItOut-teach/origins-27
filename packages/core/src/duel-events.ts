import type { Loot } from "./rivals";
import type { Battle, GameEvent } from "./types";

export interface DefenderSide {
  readonly won: boolean;
  readonly at: number;
  readonly rival: string;
  readonly taken: Loot;
  readonly troopsLost: number;
  readonly battle: Battle;
  readonly friend: true | undefined;
}

export function duelDefenderEvent(side: DefenderSide): GameEvent {
  const { won, at, rival, taken, troopsLost, battle } = side;
  const { friend } = side;
  const told = { versus: true, ...(friend === undefined ? {} : { friend }) } as const;
  if (!won) return { type: "attackRepelled", at, rival, troopsLost, battle, ...told };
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
    ...told,
  };
}
