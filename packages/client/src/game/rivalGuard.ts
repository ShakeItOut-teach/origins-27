/**
 * La garde d'un rival telle que l'écran la dit : la fourchette du moteur d'un organisme non
 * espionné, dans un texte à trous, et le mot d'une garde affaiblie.
 */
import { guardEstimate, onLand } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { TextKey } from "@o27/data";

import { landWordKey } from "./eventNames";
import { fillText } from "./text";

/** La fourchette d'une garde non espionnée, dans un texte à trous `{a}` et `{b}`. */
export function guardRangeText(template: string, guard: number): string {
  const range = guardEstimate(guard);
  return fillText(template, { a: String(range.low), b: String(range.high) });
}

/** Une garde affaiblie par la zone sans oxygène ; par les cendres, pour un APEX (ADR 0115). */
export function weakenedKey(state: PlayerState): TextKey {
  return landWordKey(onLand(state), "state.weakened");
}
