import { bannerOf, humansBySlot, rivalName, seasonDay, seenOrganisms } from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import type { BannerId } from "@o27/data";
import { NO_LOOK, playerLook } from "./playerLook";
import type { PlayerLook } from "./playerLook";
import { isVisible } from "./unlock";

export interface PlayerFacts {
  readonly name: string | null;
  readonly human: boolean;
  readonly look: PlayerLook;
  readonly place: (OceanCell & { readonly zone: number }) | null;
  readonly banner: BannerId | null;
}

const UNKNOWN: PlayerFacts = {
  name: null,
  human: false,
  look: NO_LOOK,
  place: null,
  banner: null,
};

function placeOf(state: PlayerState, slot: number): PlayerFacts["place"] {
  if (!isVisible("worldMap", state.tier)) return null;
  const seen = seenOrganisms(state, seasonDay(state, state.now)).find((one) => one.slot === slot);
  return seen === undefined ? null : { zone: seen.zone, x: seen.x, y: seen.y };
}

export function playerFacts(state: PlayerState, slot: number): PlayerFacts {
  const id = `o:${String(slot)}`;
  const name = rivalName(state, id);
  if (name === "") return UNKNOWN;
  const card = humansBySlot(state).get(slot);
  const banner = card === undefined ? bannerOf(state.worldSeed, slot) : card.banner;
  return {
    name,
    human: card !== undefined,
    look: playerLook(state, id),
    place: placeOf(state, slot),
    banner: isVisible("alliances", state.tier) ? banner : null,
  };
}
