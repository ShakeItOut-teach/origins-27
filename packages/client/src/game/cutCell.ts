import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { nearestPigment, swatchEdge, washColor } from "./pigment";

export function cutCellLook(state: PlayerState): CSSProperties {
  const pigment = state.pigment ?? nearestPigment(describeCreature(state).hue);
  return { "--cell-wash": washColor(pigment), "--cell-edge": swatchEdge(pigment) } as CSSProperties;
}
