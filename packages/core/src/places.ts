import { BALANCE } from "@o27/data";

const { organisms, guests } = BALANCE.world;

export const WORLD_PLACES = organisms + guests;

export function isGuestPlace(slot: number): boolean {
  return slot >= organisms && slot < WORLD_PLACES;
}

export function slotOf(rivalId: string): number | null {
  const found = /^o:(\d{1,4})$/.exec(rivalId);
  return found === null ? null : Number(found[1]);
}

export function isRivalId(id: string): boolean {
  return id.startsWith("r:") || slotOf(id) !== null;
}

export function hasOrganism(slot: number): boolean {
  return slot < organisms;
}
