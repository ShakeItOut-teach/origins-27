import { line, partyDefense } from "./battle";
import { partyOf } from "./hunt";
import type { FoePaths } from "./paths";
import { speciesOf } from "./species";
import type { Party } from "./hunt";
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

export function withFallen(
  lines: readonly BattleLine[],
  losses: readonly Party[],
  foe: FoePaths,
): BattleLine[] {
  return lines.map((entry, index) => ({
    ...entry,
    lost: partyDefense(losses[index] ?? partyOf(), foe),
  }));
}
