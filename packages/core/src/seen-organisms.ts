import { crowdStamp, humansBySlot } from "./crowd";
import { ZONE_COUNT, cellIn, oceanOrganisms } from "./ocean";
import type { OceanOrganism } from "./ocean";
import type { HumanCard, PlayerState } from "./types";

let seenKey = "";
let seen: readonly OceanOrganism[] = [];

function humanAt(worldSeed: number, organism: OceanOrganism, card: HumanCard): OceanOrganism {
  const { x, y, zone } = card;
  if (zone >= ZONE_COUNT) return organism;
  const cell =
    x === undefined || y === undefined ? cellIn(worldSeed, organism.slot, zone) : { x, y };
  return { ...organism, x: cell.x, y: cell.y, zone };
}

export function seenOrganisms(state: PlayerState, day: number): readonly OceanOrganism[] {
  const all = oceanOrganisms(state.worldSeed, day);
  const humans = humansBySlot(state);
  if (humans.size === 0) return all;
  const key = [state.worldSeed, state.slot, day, crowdStamp(state)].join("/");
  if (key === seenKey) return seen;
  seen = all.map((organism) => {
    const card = humans.get(organism.slot);
    return card === undefined ? organism : humanAt(state.worldSeed, organism, card);
  });
  seenKey = key;
  return seen;
}
