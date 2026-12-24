import { line, partyDefense } from "./battle";
import type { FoePaths } from "./paths";
import { speciesOf } from "./species";
import type { BattleLine, Step } from "./types";

export function helperLinesOf(
  steps: readonly Step[],
  counted: readonly boolean[],
  foe: FoePaths,
): BattleLine[] {
  return steps.flatMap(({ state }, index) => {
    const { escort } = state;
    if (counted[index] !== true || escort === null) return [];
    const value = partyDefense(escort.party, foe);
    return [{ ...line("reinforcements", value), name: speciesOf(state).name }];
  });
}
