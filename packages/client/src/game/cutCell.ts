import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { PigmentId } from "@o27/data";
import type { CSSProperties } from "react";
import { nearestPigment, PIGMENT_TOKEN, swatchEdge, washColor } from "./pigment";

const pigmentOf = (state: PlayerState): PigmentId =>
  state.pigment ?? nearestPigment(describeCreature(state).hue);

export const cellWash = (state: PlayerState): string => `${PIGMENT_TOKEN[pigmentOf(state)]}-wash`;

export function cutCellLook(state: PlayerState): CSSProperties {
  const pigment = pigmentOf(state);
  return { "--cell-wash": washColor(pigment), "--cell-edge": swatchEdge(pigment) } as CSSProperties;
}
