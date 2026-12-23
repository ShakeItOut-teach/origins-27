import type { PartyBox } from "./hatchMotion";
import type { Party } from "./hatchParty";

export const BOX: PartyBox = {
  width: 375,
  height: 667,
  x: 187,
  y: 270,
  halfWidth: 110,
  halfHeight: 156,
  mouthX: 187,
  mouthY: 440,
};

export function figureCount(party: Party): number {
  const all = [...party.garlands, ...party.swarms];
  return all.reduce((sum, one) => sum + one.count, party.guests.length + party.gathering);
}
