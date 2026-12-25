import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { PigmentId } from "@o27/data";
import type { CSSProperties } from "react";
import { nearestPigment, swatchEdge, washColor, washToken } from "./pigment";

const pigmentOf = (state: PlayerState): PigmentId =>
  state.pigment ?? nearestPigment(describeCreature(state).hue);

export const cellWash = (state: PlayerState): string => washToken(pigmentOf(state));

export function cutCellLook(state: PlayerState): CSSProperties {
  const pigment = pigmentOf(state);
  return { "--cell-wash": washColor(pigment), "--cell-edge": swatchEdge(pigment) } as CSSProperties;
}
