import { humansBySlot, readShownPortrait } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { FriendHostRead, FriendRead } from "@o27/data/friends-page";
import { playerFacts } from "./playerFacts";
import type { PlayerFacts } from "./playerFacts";
import type { PlayerLook } from "./playerLook";

export function faceLook(face: FriendHostRead, seed: number): PlayerLook {
  return { ...readShownPortrait(face.portrait), hue: face.hue ?? 0, seed };
}

export const friendLook = (friend: FriendRead): PlayerLook =>
  faceLook(friend, friend.slot ?? friend.id);

export function friendFacts(state: PlayerState, friend: FriendRead): PlayerFacts {
  const { slot } = friend;
  if (slot !== undefined && humansBySlot(state).has(slot)) {
    const met = playerFacts(state, slot);
    return { ...met, name: met.name ?? friend.name };
  }
  return { name: friend.name, human: true, look: friendLook(friend), place: null, banner: null };
}
