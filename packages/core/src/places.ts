import { BALANCE } from "@o27/data";

const { organisms, guests } = BALANCE.world;

export const WORLD_PLACES = organisms + guests;

export function isGuestPlace(slot: number): boolean {
  return slot >= organisms;
}
