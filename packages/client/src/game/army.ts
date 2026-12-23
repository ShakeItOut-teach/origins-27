import { aliveParty, birthSchedule, trainingRefusal, troopShown } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { troopLook } from "./glyphsTroops";

export interface ArmyView {
  readonly front: readonly TroopId[];
  readonly old: readonly TroopId[];
}

const rankOf = (id: TroopId): number => troopLook(id).rank;

const topRank = (ids: readonly TroopId[]): number => Math.max(0, ...ids.map(rankOf));

const strongestFirst = (one: TroopId, other: TroopId): number =>
  rankOf(other) - rankOf(one) || BALANCE.troops[other].power - BALANCE.troops[one].power;

export const rowsOf = (troops: Readonly<Record<TroopId, number>>): TroopId[] =>
  TROOP_IDS.filter((id) => troops[id] > 0).sort(strongestFirst);

export function ranksOf(ids: readonly TroopId[]): number[] {
  return [...new Set(ids.map(rankOf))].sort((one, other) => one - other);
}

export function growingOf(state: PlayerState): ReadonlyMap<TroopId, number> {
  const growing = new Map<TroopId, number>();
  for (const { troop, count } of birthSchedule(state))
    growing.set(troop, (growing.get(troop) ?? 0) + count);
  return growing;
}

export function armyView(state: PlayerState, last: TroopId | null): ArmyView {
  const open = TROOP_IDS.filter((id) => troopShown(state, id));
  const alive = aliveParty(state);
  const growing = growingOf(state);
  const owned = open.filter((id) => alive[id] > 0);
  const [ownedTop, openTop] = [topRank(owned), topRank(open)];
  const inFront = (id: TroopId): boolean =>
    id === last ||
    growing.has(id) ||
    rankOf(id) === openTop ||
    (alive[id] > 0 && rankOf(id) === ownedTop);
  const ranged = [...open].sort(
    (one, other) => Number(alive[other] > 0) - Number(alive[one] > 0) || strongestFirst(one, other),
  );
  return {
    front: ranged.filter(inFront),
    old: ranged.filter((id) => !inFront(id)),
  };
}

export function keptArmy(opened: ArmyView, state: PlayerState): ArmyView {
  const open = TROOP_IDS.filter((id) => troopShown(state, id));
  const known = [...opened.front, ...opened.old];
  const added = open.filter((id) => !known.includes(id)).sort(strongestFirst);
  return {
    front: [...opened.front.filter((id) => open.includes(id)), ...added],
    old: opened.old.filter((id) => open.includes(id)),
  };
}

export function openingPick(state: PlayerState, last: TroopId | null): TroopId | null {
  const view = armyView(state, last);
  const ready = view.front.find((id) => trainingRefusal(state, id, 1) === null);
  return pickedTroop(view, last, ready ?? null);
}

export function pickedTroop(
  view: ArmyView,
  chosen: TroopId | null,
  last: TroopId | null,
): TroopId | null {
  const open = [...view.front, ...view.old];
  return [chosen, last].find((id) => id !== null && open.includes(id)) ?? open[0] ?? null;
}
