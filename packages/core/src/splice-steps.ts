import { TROOP_NEXT } from "@o27/data";
import type { TroopId } from "@o27/data";

export function spliceSteps(troop: TroopId, into: TroopId): readonly TroopId[] {
  const steps: TroopId[] = [];
  for (let next = TROOP_NEXT[troop]; next !== undefined; next = TROOP_NEXT[next]) {
    steps.push(next);
    if (next === into) return steps;
  }
  return [];
}
