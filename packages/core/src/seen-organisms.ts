import { BALANCE } from "@o27/data";
import { crowdStamp, humansBySlot } from "./crowd";
import { ZONE_COUNT, cellIn, oceanOrganisms, organismHue } from "./ocean";
import type { OceanOrganism } from "./ocean";
import { WORLD_PLACES } from "./places";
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

function guestsSeen(
  worldSeed: number,
  humans: ReadonlyMap<number, HumanCard>,
): readonly OceanOrganism[] {
  const found: OceanOrganism[] = [];
  for (let slot = BALANCE.world.organisms; slot < WORLD_PLACES; slot++) {
    const card = humans.get(slot);
    if (card === undefined || card.zone >= ZONE_COUNT) continue;
    const absent = { slot, x: 0, y: 0, zone: card.zone, hue: organismHue(worldSeed, slot) };
    found.push(humanAt(worldSeed, absent, card));
  }
  return found;
}

export function seenOrganisms(state: PlayerState, day: number): readonly OceanOrganism[] {
  const all = oceanOrganisms(state.worldSeed, day);
  const humans = humansBySlot(state);
  if (humans.size === 0) return all;
  const key = [state.worldSeed, state.slot, day, crowdStamp(state)].join("/");
  if (key === seenKey) return seen;
  const settled = all.map((organism) => {
    const card = humans.get(organism.slot);
    return card === undefined ? organism : humanAt(state.worldSeed, organism, card);
  });
  seen = [...settled, ...guestsSeen(state.worldSeed, humans)];
  seenKey = key;
  return seen;
}
