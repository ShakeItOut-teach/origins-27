import {
  aliveParty,
  birthSchedule,
  closedRanks,
  lockedIn,
  pathOf,
  trainingRefusal,
  troopShown,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { TROOP_DRAWINGS, troopLook } from "./glyphsTroops";
import type { Role } from "./glyphsTroops";

export type ArmyRole = Exclude<Role, "egal"> | "branche";
export const ARMY_ROLES: readonly ArmyRole[] = ["frappe", "defend", "file", "porte", "branche"];

export interface ArmyLevel {
  readonly troop: TroopId;
  readonly rank: number;
  readonly owned: number;
  readonly growing: number;
  readonly locked: number;
  readonly open: boolean;
}

export interface ArmyLine {
  readonly role: ArmyRole;
  readonly lead: TroopId;
  readonly figure?: TroopId;
  readonly open: boolean;
  readonly owned: number;
  readonly levels: readonly ArmyLevel[];
}

export const rankOf = (id: TroopId): number => troopLook(id).rank;

export const strongestFirst = (one: TroopId, other: TroopId): number =>
  rankOf(other) - rankOf(one) || BALANCE.troops[other].power - BALANCE.troops[one].power;

export const rowsOf = (troops: Readonly<Record<TroopId, number>>): TroopId[] =>
  TROOP_IDS.filter((id) => troops[id] > 0).sort(strongestFirst);

export function roleOf(troop: TroopId): ArmyRole {
  const { role } = TROOP_DRAWINGS[troop];
  return role === "egal" || pathOf(troop) !== null ? "branche" : role;
}

export function growingOf(state: PlayerState): ReadonlyMap<TroopId, number> {
  const growing = new Map<TroopId, number>();
  for (const { troop, count } of birthSchedule(state))
    growing.set(troop, (growing.get(troop) ?? 0) + count);
  return growing;
}

const totalOf = (levels: readonly ArmyLevel[]): number =>
  levels.reduce((sum, level) => sum + level.owned, 0);

export function armyLines(state: PlayerState): ArmyLine[] {
  const open = TROOP_IDS.filter((id) => troopShown(state, id));
  const closed = closedRanks(state).flatMap(({ troops }) => troops);
  const alive = aliveParty(state);
  const growing = growingOf(state);
  return ARMY_ROLES.flatMap((role) => {
    const mine = (ids: readonly TroopId[]): TroopId[] =>
      ids.filter((id) => roleOf(id) === role).sort(strongestFirst);
    const [known, locked] = [mine(open), mine(closed)];
    const lead = known[0] ?? locked.at(-1);
    if (lead === undefined) return [];
    const levels = [...known, ...locked]
      .sort((one, other) => strongestFirst(other, one))
      .map((troop) => ({
        troop,
        rank: rankOf(troop),
        owned: alive[troop] - lockedIn(state, troop),
        growing: growing.get(troop) ?? 0,
        locked: lockedIn(state, troop),
        open: open.includes(troop),
      }));
    return [{ role, lead, open: known.length > 0, owned: totalOf(levels), levels }];
  });
}

export function ranksOf(lines: readonly ArmyLine[]): number[] {
  const ranks = lines.flatMap((line) => line.levels.map((level) => level.rank));
  return [...new Set(ranks)].sort((one, other) => one - other);
}

export function openingPick(state: PlayerState, last: TroopId | null): TroopId | null {
  if (last !== null && troopShown(state, last)) return last;
  const leads = armyLines(state).flatMap((line) => (line.open ? [line.lead] : []));
  return leads.find((id) => trainingRefusal(state, id, 1) === null) ?? leads[0] ?? null;
}

export function pickedTroop(lines: readonly ArmyLine[], chosen: TroopId | null): TroopId | null {
  const known = lines.some((line) => line.levels.some((level) => level.troop === chosen));
  return known ? chosen : (lines[0]?.lead ?? null);
}

export function openTroopLike(lines: readonly ArmyLine[], picked: TroopId): TroopId {
  const known = lines.flatMap(({ levels }) => levels).filter(({ open }) => open);
  const own = lines.find(({ role }) => role === roleOf(picked))?.lead;
  const ids = known.map(({ troop }) => troop);
  return [picked, own, ...ids].find((id) => id !== undefined && ids.includes(id)) ?? picked;
}
