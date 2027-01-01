import { rivalFace, shownPortrait, slotOf } from "@o27/core";
import type { PlayerState, RankRow } from "@o27/core";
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

export function playerLook(
  state: PlayerState,
  id: string,
  at = Number.POSITIVE_INFINITY,
): PlayerLook {
  const face = rivalFace(state, id, at);
  if (face === null) return NO_LOOK;
  return { ...face.portrait, hue: face.hue, seed: slotOf(id) ?? face.hue };
}

export function ownLook(state: PlayerState): PlayerLook {
  return { ...shownPortrait(state), ...ownCell(state) };
}

export function wearsOwnCell({ figure, water, outline }: PortraitLook): boolean {
  return (
    figure === PLAIN_PORTRAIT.figure &&
    water === PLAIN_PORTRAIT.water &&
    outline === PLAIN_PORTRAIT.outline
  );
}

export function rowLook(state: PlayerState, row: RankRow): PlayerLook {
  return row.me ? ownLook(state) : { ...row.portrait, hue: row.hue, seed: row.slot };
}
