import { BALANCE } from "@o27/data";
import { crowdStamp, humansBySlot } from "./crowd";
import { ZONE_COUNT, cellIn, oceanOrganisms, organismHue } from "./ocean";
import type { OceanOrganism } from "./ocean";
import { WORLD_PLACES } from "./places";
import type { HumanCard, PlayerState } from "./types";
import { seasonDay } from "./unlock";

let seenKey = "";
let seen: readonly OceanOrganism[] = [];

function humanAt(worldSeed: number, card: HumanCard): OceanOrganism | null {
  const { slot, x, y, zone } = card;
  if (zone >= ZONE_COUNT) return null;
  const cell = x === undefined || y === undefined ? cellIn(worldSeed, slot, zone) : { x, y };
  return { slot, x: cell.x, y: cell.y, zone, hue: organismHue(worldSeed, slot) };
}

function guestsSeen(
  worldSeed: number,
  humans: ReadonlyMap<number, HumanCard>,
): readonly OceanOrganism[] {
  const found: OceanOrganism[] = [];
  for (let slot = BALANCE.world.organisms; slot < WORLD_PLACES; slot++) {
    const card = humans.get(slot);
    const guest = card === undefined ? null : humanAt(worldSeed, card);
    if (guest !== null) found.push(guest);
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
    return card === undefined ? organism : (humanAt(state.worldSeed, card) ?? organism);
  });
  seen = [...settled, ...guestsSeen(state.worldSeed, humans)];
  seenKey = key;
  return seen;
}

export function seenOrganism(state: PlayerState, slot: number): OceanOrganism | undefined {
  return seenOrganisms(state, seasonDay(state, state.now)).find((one) => one.slot === slot);
}
