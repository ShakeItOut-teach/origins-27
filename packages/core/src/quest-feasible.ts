import { BALANCE } from "@o27/data";
import type { QuestId } from "@o27/data";
import { canChooseGenes } from "./gene-grid";
import { maxLevelOf } from "./stats";
import type { PlayerState } from "./types";

const RULES: Partial<Readonly<Record<QuestId, (state: PlayerState) => boolean>>> = {
  mutate: canChooseGenes,
  upgradeStore: (state) => state.organelles.vacuole < maxLevelOf(state, "vacuole"),
};

export function feasible(state: PlayerState, id: QuestId): boolean {
  if (BALANCE.quests.pool[id].tier > state.tier) return false;
  return RULES[id]?.(state) ?? true;
}
