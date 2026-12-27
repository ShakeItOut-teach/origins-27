import { readShownPortrait } from "@o27/core";
import { elementTier } from "@o27/data";
import type { Portrait } from "@o27/data";
import { isCount } from "./db";

export type Row = Readonly<Record<string, unknown>>;

export interface FriendFace {
  readonly name: string | null;
  readonly portrait: Portrait;
  readonly hue?: number;
}

export interface FriendSpot {
  readonly slot?: number;
  readonly zone?: number;
}

const MAP_TIER = elementTier("worldMap");

export const nameOf = ({ nom }: Row): string | null => (typeof nom === "string" ? nom : null);

export const faceOf = (row: Row): FriendFace => ({
  name: nameOf(row),
  portrait: readShownPortrait(row.portrait),
  ...(isCount(row.teinte) && row.teinte < 360 ? { hue: row.teinte } : {}),
});

export const seatOf = ({ place }: Row): Pick<FriendSpot, "slot"> =>
  isCount(place) ? { slot: place } : {};

export function spotOf(row: Row, tier: number): FriendSpot {
  const slot = seatOf(row);
  return slot.slot !== undefined && tier >= MAP_TIER && isCount(row.zone)
    ? { ...slot, zone: row.zone }
    : slot;
}
