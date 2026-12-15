/**
 * La garde d'un rival telle que l'écran la dit. Un organisme : exacte une fois espionné, sinon
 * la fourchette du moteur. Une espèce humaine : sa défense espionnée, sinon le signe « inconnue ».
 * Les mots et les signes viennent des textes (`t`).
 */
import { guardEstimate, onLand } from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import type { TextKey } from "@o27/data";

import { landWordKey } from "./eventNames";

type Translate = (key: TextKey) => string;

/** La fourchette d'une garde non espionnée, dans un texte à trous `{a}` et `{b}`. */
export function guardRangeText(template: string, guard: number): string {
  const range = guardEstimate(guard);
  return template.replace("{a}", String(range.low)).replace("{b}", String(range.high));
}

/** Le texte de garde de la liste des rivaux. */
export function guardLine(
  state: PlayerState,
  rival: Rival,
  guard: number,
  knowsGuard: boolean,
  t: Translate,
): string {
  const intel = rival.human ? state.intel[rival.id] : undefined;
  if (intel !== undefined && intel.defense > 0) return String(intel.defense);
  if (rival.human) return t("label.guardUnknown");
  return knowsGuard ? String(guard) : guardRangeText(t("label.guardSpan"), guard);
}

/** Une garde affaiblie par la zone sans oxygène ; par les cendres, pour un APEX (ADR 0115). */
export function weakenedKey(state: PlayerState): TextKey {
  return landWordKey(onLand(state), "state.weakened");
}
