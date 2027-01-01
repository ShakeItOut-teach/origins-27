import { BALANCE, TROOP_IDS, TROOP_NEXT } from "@o27/data";
import type { TroopId } from "@o27/data";

export type TroopRole = "strike" | "guard" | "carry";

const ROOTS: Readonly<Partial<Record<TroopId, TroopRole>>> = {
  hunter: "strike",
  swift: "strike",
  armored: "guard",
  carrier: "carry",
};

function chainRoot(troop: TroopId): TroopId {
  const before = TROOP_IDS.find((id) => TROOP_NEXT[id] === troop);
  return before === undefined ? troop : chainRoot(before);
}

export function troopRole(troop: TroopId): TroopRole {
  const known = ROOTS[chainRoot(troop)];
  if (known !== undefined) return known;
  const { power, defense, carry } = BALANCE.troops[troop];
  if (carry > power && carry > defense) return "carry";
  return defense > power ? "guard" : "strike";
}
