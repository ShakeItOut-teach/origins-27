import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { PigmentId } from "@o27/data";
import { nearestPigment, washToken } from "./pigment";

const pigmentOf = (state: PlayerState): PigmentId =>
  state.pigment ?? nearestPigment(describeCreature(state).hue);

export const cellWash = (state: PlayerState): string => washToken(pigmentOf(state));
