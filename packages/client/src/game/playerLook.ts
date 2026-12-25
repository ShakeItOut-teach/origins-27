import { humansBySlot, rivalFace, shownPortrait, slotOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import { ownCell } from "./ownCell";
import type { OwnCell } from "./ownCell";
import type { PortraitLook } from "./portraitChoice";

export interface PlayerLook extends PortraitLook, OwnCell {
  readonly locked?: boolean;
}

export const NO_LOOK: PlayerLook = {
  figure: null,
  water: "night",
  outline: "membrane",
  hue: 0,
  seed: 0,
  locked: true,
};

export function playerLook(state: PlayerState, id: string): PlayerLook {
  const face = rivalFace(state, id);
  if (face === null) return NO_LOOK;
  const slot = slotOf(id);
  const card = slot === null ? undefined : humansBySlot(state).get(slot);
  return { ...(card?.portrait ?? PLAIN_PORTRAIT), hue: face.hue, seed: slot ?? face.hue };
}

export function ownLook(state: PlayerState): PlayerLook {
  return { ...shownPortrait(state), ...ownCell(state) };
}
