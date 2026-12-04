/**
 * La recherche militaire : de petits pouvoirs pour les cellules filles. Chaque niveau coûte
 * le double du précédent : les premiers sont à portée de tous, les derniers demandent une
 * réserve immense : il faut d'abord agrandir la Vacuole.
 */
import { BALANCE, DRILL_IDS } from "@o27/data";
import type { DrillId, ResourceId, StatId } from "@o27/data";
import { MICRO } from "./types";
import type { PlayerState } from "./types";

const RULES = BALANCE.drills;

/** Ce qu'un pouvoir donne à sa statistique, en pourcentage, au niveau demandé. */
export function drillBonus(id: DrillId, level: number): number {
  if (level === 0) return 0;
  return RULES.powers[id].percentPerLevel * level;
}

/** Ce que les pouvoirs acquis ajoutent (ou retirent) à une statistique, en pourcentage. */
export function drillPercent(state: PlayerState, stat: StatId): number {
  let total = 0;
  for (const id of DRILL_IDS) {
    if (RULES.powers[id].stat === stat) total += drillBonus(id, state.drills[id]);
  }
  return total;
}

export interface DrillOffer {
  readonly toLevel: number;
  /** Prix du niveau suivant, en millionièmes d'unité. */
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly blocked: "locked" | "maxLevel" | null;
}

/** Le niveau le plus haut d'un pouvoir : le même pour tous, dès l'ouverture. */
export function drillMaxLevel(): number {
  return RULES.maxLevel;
}

/** Ce que coûte le niveau suivant d'un pouvoir. */
export function drillOffer(state: PlayerState, id: DrillId): DrillOffer {
  const level = state.drills[id];
  let factor = MICRO;
  for (let step = 0; step < level; step++) {
    factor = Math.floor((factor * RULES.costGrowthPercent) / 100);
  }
  return {
    toLevel: level + 1,
    cost: {
      sugar: RULES.cost.sugar * factor,
      bricks: RULES.cost.bricks * factor,
      proteins: RULES.cost.proteins * factor,
    },
    blocked: state.tier < RULES.tier ? "locked" : level >= drillMaxLevel() ? "maxLevel" : null,
  };
}
