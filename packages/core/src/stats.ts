/** Valeurs dérivées de l'état : production, stockage, coûts, durées. Entiers uniquement. */
import { BALANCE, ORGANELLE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, StatId } from "@o27/data";
import { alliancePercent } from "./banners";
import { companionPercent } from "./companion";
import { playerAnoxia } from "./events";
import { drillPercent } from "./drills";
import { evolutionPercent } from "./evolutions";
import { lineagePercent } from "./genes";
import { anoxiaProof, pathPercent } from "./paths";
import { MICRO } from "./types";
import type { PlayerState } from "./types";

/** Les organites qui donnent un bonus par niveau : la liste ne change jamais. */
const BONUS_ORGANELLES = ORGANELLE_IDS.filter(
  (id) => BALANCE.organelles[id].effect.kind === "bonus",
);

/** Les statistiques où moins, c'est mieux : durées, coûts, entretien, pertes. */
const LOWER_IS_BETTER: ReadonlySet<StatId> = new Set<StatId>([
  "buildTime",
  "buildCost",
  "upkeep",
  "travelTime",
  "trainTime",
  "losses",
]);

/** Ce que le Noyau ajoute à une statistique : un peu, à toutes, à chaque niveau au-delà du premier. */
export function nucleusPercent(state: PlayerState, stat: StatId): number {
  const levels = Math.max(0, state.organelles.nucleus - 1);
  const percent = levels * BALANCE.nucleusRule.statPercentPerLevel;
  return LOWER_IS_BETTER.has(stat) ? -percent : percent;
}

/**
 * Le niveau qu'un organite ne peut pas dépasser à cause du Noyau : celui du Noyau (prévu,
 * chantiers compris), un de plus pour la réserve. Le Noyau lui-même n'a pas cette limite.
 */
export function nucleusCap(state: PlayerState, organelle: OrganelleId): number {
  if (organelle === "nucleus") return Number.POSITIVE_INFINITY;
  const nucleus = plannedLevel(state, "nucleus");
  const storage = BALANCE.organelles[organelle].effect.kind === "storage";
  return nucleus + (storage ? BALANCE.nucleusRule.storageAhead : 0);
}

/**
 * Somme des pourcentages apportés à une statistique : mutations, lignées, évolutions
 * exprimées, le Noyau, les branches des 27 chemins, et organites qui donnent un bonus par niveau.
 */
export function modifierPercent(state: PlayerState, stat: StatId): number {
  let total =
    nucleusPercent(state, stat) +
    lineagePercent(state, stat) +
    evolutionPercent(state, stat) +
    companionPercent(state, stat) +
    alliancePercent(state, stat) +
    drillPercent(state, stat) +
    pathPercent(state, stat);
  for (const id of BONUS_ORGANELLES) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "bonus" && effect.stat === stat) {
      total += effect.percentPerLevel * state.organelles[id];
    }
  }
  for (const id of state.mutations) {
    const mutation = BALANCE.mutations[id];
    if (mutation.stat === stat) total += mutation.percent;
  }
  // Les bonus s'additionnent, mais une durée ou un coût ne tombe jamais sous le quart.
  return Math.max(BALANCE.modifierFloorPercent, total);
}

function applyPercent(value: number, percent: number): number {
  return Math.floor((value * (100 + percent)) / 100);
}

/**
 * La force d'un adversaire telle que le joueur la rencontre : ses bonus d'attaque reviennent
 * à affaiblir ce qu'il affronte. Jamais moins de 1.
 */
export function foePower(state: PlayerState, power: number): number {
  return Math.max(1, Math.floor((power * 100) / (100 + modifierPercent(state, "attack"))));
}

/** Durée d'un trajet dans l'océan, une fois comptés les gènes de mobilité. */
export function travelMs(state: PlayerState, ms: number): number {
  return Math.max(1000, applyPercent(ms, modifierPercent(state, "travelTime")));
}

/**
 * Niveau maximum d'un organite pour ce joueur : celui d'origine, puis davantage une fois les
 * rangs supérieurs ouverts.
 */
export function maxLevelOf(_state: PlayerState, organelle: OrganelleId): number {
  // Aucun plafond daté : un joueur qui a de quoi payer peut toujours évoluer.
  return Math.max(BALANCE.organelles[organelle].maxLevel, BALANCE.higherRanks.maxLevel);
}

/**
 * Le niveau qu'aura un organite une fois achevés le chantier en cours et la file : c'est à
 * partir de lui que l'on prévoit le niveau suivant.
 */
export function plannedLevel(state: PlayerState, organelle: OrganelleId): number {
  let level = state.organelles[organelle];
  if (state.construction?.organelle === organelle)
    level = Math.max(level, state.construction.toLevel);
  for (const entry of state.buildQueue) {
    if (entry.organelle === organelle) level = Math.max(level, entry.toLevel);
  }
  return level;
}

/** Vrai si un chantier de plus peut attendre dans la file. */
export function queueHasRoom(state: PlayerState): boolean {
  return state.tier >= BALANCE.buildQueue.tier && state.buildQueue.length < BALANCE.buildQueue.size;
}

/** Vrai au-delà du niveau d'origine : les rangs supérieurs, longs et chers, pour les plus assidus. */
export function isHigherLevel(organelle: OrganelleId, level: number): boolean {
  return level > BALANCE.organelles[organelle].maxLevel;
}

/**
 * Grandit de niveau en niveau jusqu'à `toLevel` : d'abord au rythme d'origine, puis, au-delà
 * du niveau maximum d'origine, au rythme des rangs supérieurs.
 */
function growLevels(
  base: number,
  earlyPercent: number,
  latePercent: number,
  steps: number,
  earlySteps: number,
): number {
  const early = Math.max(0, Math.min(steps, earlySteps));
  return grow(grow(base, earlyPercent, early), latePercent, Math.max(0, steps - early));
}

/** Multiplie `times` fois par `growthPercent` %, en arrondissant vers le bas à chaque pas. */
function grow(base: number, growthPercent: number, times: number): number {
  let value = base;
  for (let i = 0; i < times; i++) value = Math.floor((value * growthPercent) / 100);
  return value;
}

/** Les protéines ne se fabriquent pas : on ne les obtient qu'en chassant. */
const PRODUCTION_STAT: Partial<Record<ResourceId, StatId>> = {
  sugar: "sugarProduction",
  bricks: "bricksProduction",
};

/** Production passive, en millionièmes d'unité par milliseconde. */
export function productionRate(state: PlayerState, resource: ResourceId): number {
  let milliPerSecond = 0;
  for (const id of ORGANELLE_IDS) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "production" && effect.resource === resource) {
      milliPerSecond += effect.milliPerSecondPerLevel * state.organelles[id];
    }
  }
  // 1 millième par seconde = 1 millionième par milliseconde.
  const stat = PRODUCTION_STAT[resource];
  const rate = applyPercent(milliPerSecond, stat === undefined ? 0 : modifierPercent(state, stat));
  // Sans oxygène, la cellule tourne au ralenti ; sauf qui vit sans air (la Fermentation).
  return playerAnoxia(state) === null || anoxiaProof(state)
    ? rate
    : applyPercent(rate, BALANCE.events.anoxia.productionPercent);
}

/** Quantité maximale stockable, en millionièmes d'unité. */
export function capacity(state: PlayerState, resource: ResourceId): number {
  let units = BALANCE.baseStorage[resource];
  let higher = 0;
  for (const id of ORGANELLE_IDS) {
    const data = BALANCE.organelles[id];
    const effect = data.effect;
    if (effect.kind === "storage") {
      const level = state.organelles[id];
      units += effect.addPerLevel * Math.min(level, data.maxLevel);
      // Au-delà du niveau maximum d'origine, chaque niveau agrandit toute la réserve au même
      // rythme que grandissent les prix : ce qui s'achète tient toujours dans la réserve.
      higher += Math.max(0, level - data.maxLevel);
    }
  }
  const grown = grow(units, BALANCE.higherRanks.costGrowthPercent, higher);
  return applyPercent(grown * MICRO, modifierPercent(state, "storage"));
}

/** Gain d'un toucher, en millionièmes d'unité. */
export function tapYield(): number {
  // Toujours le même : aucun organite, aucune mutation ne le change.
  return BALANCE.tap.yieldMilli * 1000;
}

/** Coût pour amener un organite au niveau `toLevel` (1 = construction), en millionièmes. */
export function levelCost(
  state: PlayerState,
  organelle: OrganelleId,
  toLevel: number,
): Readonly<Record<ResourceId, number>> {
  const data = BALANCE.organelles[organelle];
  const growth = BALANCE.upgrade.costGrowthPercent;
  const late = BALANCE.higherRanks.costGrowthPercent;
  const sugar = growLevels(
    data.buildCost.sugar * MICRO,
    growth,
    late,
    toLevel - 1,
    data.maxLevel - 1,
  );
  const bricks =
    toLevel <= 1
      ? data.buildCost.bricks * MICRO
      : growLevels(data.upgradeBricks * MICRO, growth, late, toLevel - 2, data.maxLevel - 2);
  const percent = modifierPercent(state, "buildCost");
  return {
    sugar: applyPercent(sugar, percent),
    bricks: applyPercent(bricks, percent),
    proteins: 0,
  };
}

/** Durée du chantier pour amener un organite au niveau `toLevel`, en millisecondes. */
export function levelDuration(state: PlayerState, organelle: OrganelleId, toLevel: number): number {
  const data = BALANCE.organelles[organelle];
  const grown = growLevels(
    data.buildSeconds * 1000,
    BALANCE.upgrade.timeGrowthPercent,
    BALANCE.higherRanks.timeGrowthPercent,
    toLevel - 1,
    data.maxLevel - 1,
  );
  // Un niveau supérieur est un vrai chantier : il dure au moins une demi-heure par rang.
  const floor =
    Math.max(0, toLevel - data.maxLevel) * BALANCE.higherRanks.minMinutesPerLevel * 60_000;
  return Math.max(1000, applyPercent(Math.max(grown, floor), modifierPercent(state, "buildTime")));
}
