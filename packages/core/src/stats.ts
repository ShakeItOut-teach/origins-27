/** Valeurs dérivées de l'état : production, stockage, coûts, durées. Entiers uniquement. */
import { BALANCE, HEROES, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { HeroSlot, OrganelleId, ResourceId, StatId } from "@o27/data";
import { departing } from "./sortie-hero";
import { onLand } from "./apex";
import { alliancePercent } from "./banners";
import { heroHousePercent } from "./buildings";
import { playerAnoxia } from "./events";
import { drillPercent } from "./drills";
import { evolutionPercent } from "./evolutions";
import { lineagePercent } from "./genes";
import { heroHundredths, heroPercent, heroSlotForce } from "./heroes";
import type { SlotForce } from "./heroes";
import { earlyNucleusDuration, earlyNucleusPrice, isEarlyNucleusRank } from "./nucleus-price";
import type { SugarBricks } from "./nucleus-price";
import { anoxiaProof, pathPercent } from "./paths";
import { startReserveMs } from "./start-reserve";
import { MICRO } from "./types";
import type { PlayerState } from "./types";

/**
 * Les organites qui donnent un bonus par niveau : la liste ne change jamais. Un organite retiré
 * n'agit plus, même bâti (ADR 0135).
 */
const BONUS_ORGANELLES = ORGANELLE_IDS.filter(
  (id) => BALANCE.organelles[id].effect.kind === "bonus" && !RETIRED_ORGANELLES.includes(id),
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

const storageLead = (organelle: OrganelleId): number =>
  BALANCE.organelles[organelle].effect.kind === "storage" ? BALANCE.nucleusRule.storageAhead : 0;

/**
 * Le niveau qu'un organite ne peut pas dépasser à cause du Noyau : celui du Noyau (prévu,
 * chantiers compris), un de plus pour la réserve. Le Noyau lui-même n'a pas cette limite.
 */
export function nucleusCap(state: PlayerState, organelle: OrganelleId): number {
  if (organelle === "nucleus") return Number.POSITIVE_INFINITY;
  return plannedLevel(state, "nucleus") + storageLead(organelle);
}

export function nucleusFor(organelle: OrganelleId, level: number): number {
  return organelle === "nucleus" ? 0 : level - storageLead(organelle);
}

function otherParts(state: PlayerState, stat: StatId): number[] {
  const parts = [
    nucleusPercent(state, stat),
    lineagePercent(state, stat),
    evolutionPercent(state, stat),
    alliancePercent(state, stat),
    drillPercent(state, stat),
    pathPercent(state, stat),
  ];
  for (const id of BONUS_ORGANELLES) {
    const effect = BALANCE.organelles[id].effect;
    if (effect.kind === "bonus" && effect.stat === stat) {
      parts.push(effect.percentPerLevel * state.organelles[id]);
    }
  }
  for (const id of state.mutations) {
    const mutation = BALANCE.mutations[id];
    if (mutation.stat === stat) parts.push(mutation.percent);
  }
  return parts;
}

/** Les statistiques qui font la force de l'armée : la part des héros y est plafonnée. */
const ARMY_STATS: ReadonlySet<StatId> = new Set<StatId>(["attack", "defense"]);

/**
 * La part des héros, plafonnée (propriétaire, 19/12/2026 : « le héros ne dépasse pas les 25% de la
 * puissance de notre armée sans l'APEX »). Avec un plafond p (25), les héros ajoutent au plus
 * (100 + les autres parts) × p / (100 − p), soit le tiers : dans la force finale (100 + toutes les
 * parts), leur part est alors p % au plus. L'unité APEX du tournoi n'est pas une part : elle reste
 * en dehors. Un malus des héros n'est jamais plafonné.
 */
function cappedHeroPart(hero: number, others: number, unit = 1): number {
  if (hero <= 0) return hero;
  const share = HEROES.maxArmySharePercent;
  const limit = Math.max(0, Math.floor(((100 + others) * unit * share) / (100 - share)));
  return Math.min(hero, limit);
}

/** Ce que les héros en place ajoutent à une statistique, plafond compris, sachant les autres parts. */
function heroPart(state: PlayerState, stat: StatId, others: readonly number[]): number {
  const hero = heroPercent(state, stat);
  if (!ARMY_STATS.has(stat)) return hero;
  return cappedHeroPart(
    hero,
    others.reduce((sum, percent) => sum + percent, 0),
  );
}

/** Les pourcentages apportés à une statistique, un par source, les héros (ADR 0135) compris. */
function modifierParts(state: PlayerState, stat: StatId): number[] {
  const others = otherParts(state, stat);
  return [...others, heroPart(state, stat, others)];
}

/**
 * Ce que les héros en place ajoutent vraiment à une statistique, en pour cent : renforcés par les
 * recherches, puis plafonnés en attaque et en défense. C'est la part que lit `modifierPercent`.
 */
export function heroArmyPercent(state: PlayerState, stat: StatId): number {
  return heroPart(state, stat, otherParts(state, stat));
}

export function heroArmyHundredths(state: PlayerState, stat: "attack" | "defense"): number {
  const others = otherParts(state, stat).reduce((sum, percent) => sum + percent, 0);
  return cappedHeroPart(heroHundredths(state, stat), others, 100);
}

function overCap(state: PlayerState, stat: StatId): number {
  if (stat !== "attack" && stat !== "defense") return 0;
  return Math.max(0, heroHundredths(state, stat) - heroArmyHundredths(state, stat));
}

function aboveFloor(state: PlayerState, stat: StatId, hundredths: number): number {
  const total = heroHundredths(state, stat);
  const floor = HEROES.movementFloorPercent * 100;
  if (total >= floor) return hundredths;
  return Math.min(0, Math.max(hundredths, floor - (total - hundredths)));
}

export function heroSlotBonusIn(state: PlayerState, slot: HeroSlot): SlotForce | null {
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) return null;
  const { stat, hundredths: strength } = heroSlotForce(state, slot, hero, owned);
  const house = slot === "offense" ? heroHousePercent(state, stat) * 100 : 0;
  const force = strength + house;
  if (force < 0) return { stat, hundredths: aboveFloor(state, stat, force) };
  return { stat, hundredths: Math.max(0, force - overCap(state, stat)) };
}

/**
 * Des pourcentages qui se multiplient : chacun s'applique à ce que les autres ont laissé.
 * −20 % puis −10 % laissent 80 % × 90 % = 72 %, soit −28 %. Arrondi au point le plus proche (un
 * demi vers le haut). Un pourcentage seul reste le même ; un pourcentage sous −100 compte pour
 * −100. Le calcul est fait en grands entiers : exact quel que soit le nombre de sources, et
 * l'ordre des sources ne change rien.
 */
export function compoundPercent(parts: readonly number[]): number {
  const factors = parts
    .filter((percent) => percent !== 0)
    .map((percent) => BigInt(Math.max(0, 100 + percent)));
  if (factors.length === 0) return 0;
  let product = 1n;
  for (const factor of factors) product *= factor;
  const scale = 100n ** BigInt(factors.length - 1);
  return Number((2n * product + scale) / (2n * scale)) - 100;
}

const COMPOUNDED: ReadonlySet<StatId> = new Set<StatId>([
  "upkeep",
  "buildTime",
  "trainTime",
  "travelTime",
  "losses",
]);

/**
 * Le pourcentage des trajets montré à l'écran (`modifierPercent`), arrondi au pour cent entier
 * (propriétaire, 21/12/2026 : « Ok pour 550 sucres et Courant porteur au-delà de la limite »,
 * ADR 0145) : les autres sources, arrêtées au plancher des durées, puis la part des héros (le
 * héros de mouvement, que Courant porteur renforce), arrêtée à son plancher à elle
 * (`HEROES.movementFloorPercent`). La durée réelle est calculée par `travelMs`, toujours en deux
 * pas, et peut s'en écarter de l'arrondi.
 */
function travelSteps(state: PlayerState): readonly number[] {
  const floor = BALANCE.modifierFloorPercent;
  const others = otherParts(state, "travelTime");
  const part = Math.max(HEROES.movementFloorPercent, heroPart(state, "travelTime", others));
  if (compoundPercent(others) > floor) return [compoundPercent([...others, part])];
  return [floor, part];
}

export function modifierPercent(state: PlayerState, stat: StatId): number {
  if (stat === "travelTime") return compoundPercent(travelSteps(state));
  const parts = modifierParts(state, stat);
  const total = COMPOUNDED.has(stat)
    ? compoundPercent(parts)
    : parts.reduce((sum, percent) => sum + percent, 0);
  return Math.max(BALANCE.modifierFloorPercent, total);
}

export function armyHundredths(state: PlayerState, stat: "attack" | "defense"): number {
  const others = otherParts(state, stat).reduce((sum, percent) => sum + percent, 0);
  const hero = cappedHeroPart(heroHundredths(state, stat), others, 100);
  return Math.max(BALANCE.modifierFloorPercent * 100, others * 100 + hero);
}

function applyPercent(value: number, percent: number): number {
  return Math.floor((value * (100 + percent)) / 100);
}

export function applyHundredths(value: number, hundredths: number): number {
  return Math.floor((value * (10_000 + hundredths)) / 10_000);
}

/**
 * La force d'un adversaire telle que le joueur la rencontre : ses bonus d'attaque reviennent
 * à affaiblir ce qu'il affronte. Jamais moins de 1.
 */
export function foePower(state: PlayerState, power: number): number {
  return Math.max(
    1,
    Math.floor((power * 10_000) / (10_000 + armyHundredths(departing(state), "attack"))),
  );
}

/** Une force d'attaque, les bonus d'attaque de l'attaquant ajoutés (gènes, recherches). */
export function withAttackBonus(attacker: PlayerState, force: number): number {
  return applyHundredths(force, armyHundredths(departing(attacker), "attack"));
}

function travelCuts(state: PlayerState): { readonly ground: number; readonly hero: number } {
  const others = compoundPercent(otherParts(state, "travelTime"));
  return {
    ground: Math.max(BALANCE.modifierFloorPercent, others),
    hero: Math.max(HEROES.movementFloorPercent * 100, heroHundredths(state, "travelTime")),
  };
}

export function travelMs(state: PlayerState, ms: number): number {
  const { ground, hero } = travelCuts(state);
  return Math.max(1000, applyHundredths(applyPercent(ms, ground), hero));
}

function travelHundredths(state: PlayerState): number {
  const { ground, hero } = travelCuts(state);
  return Math.round(((100 + ground) * (10_000 + hero)) / 100) - 10_000;
}

export function modifierChange(
  before: PlayerState,
  after: PlayerState,
  stat: StatId,
): { readonly now: number; readonly next: number } {
  const now = modifierPercent(before, stat);
  const next = modifierPercent(after, stat);
  if (stat !== "travelTime") return { now, next };
  const exact = { now: travelHundredths(before), next: travelHundredths(after) };
  if (exact.now === exact.next) return { now, next: now };
  if (now !== next) return { now, next };
  return { now: Math.round(exact.now / 10) / 10, next: Math.round(exact.next / 10) / 10 };
}

/** Le plus haut rang d'un organite sous la mer : celui des rangs supérieurs. */
function seaTop(organelle: OrganelleId): number {
  return Math.max(BALANCE.organelles[organelle].maxLevel, BALANCE.higherRanks.maxLevel);
}

/** Le plus haut niveau qu'un organite puisse jamais avoir : le dernier rang de la terre ferme. */
export function topLevel(organelle: OrganelleId): number {
  return seaTop(organelle) + BALANCE.apex.landRanks.levels;
}

/**
 * Niveau maximum d'un organite pour ce joueur : le plus haut rang de la mer, ouvert dès le premier
 * jour, et sur la terre ferme les rangs de plus de l'APEX (ADR 0115, décision 6).
 */
export function maxLevelOf(state: PlayerState, organelle: OrganelleId): number {
  // Aucun plafond daté : un joueur qui a de quoi payer peut toujours évoluer.
  return seaTop(organelle) + (onLand(state) ? BALANCE.apex.landRanks.levels : 0);
}

/**
 * Ce qui empêche un organite de monter d'un rang au-delà de `level` ; `null` si rien. Au plus
 * haut rang de la mer, le refus dit le chemin : sortir des eaux. Puis le Noyau commande la
 * cellule : on ne monte un organite qu'à son niveau.
 */
export function upgradeBlock(
  state: PlayerState,
  organelle: OrganelleId,
  level: number,
): "maxLevel" | "needsLand" | "needsNucleus" | null {
  if (level >= maxLevelOf(state, organelle)) {
    return onLand(state) || level >= topLevel(organelle) ? "maxLevel" : "needsLand";
  }
  return level + 1 > nucleusCap(state, organelle) ? "needsNucleus" : null;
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

/** Un chantier de la file, et ce qu'on en prévoit : sa durée, son début et sa fin. */
export interface QueuedPlan {
  readonly organelle: OrganelleId;
  readonly toLevel: number;
  /** Ce qu'il a coûté, payé d'avance : ce que rendrait son retrait. */
  readonly paid: PlayerState["buildQueue"][number]["paid"];
  readonly durationMs: number;
  readonly startsAt: number;
  readonly endsAt: number;
}

function afterCurrent(state: PlayerState): PlayerState["organelles"] {
  const current = state.construction;
  return current === null
    ? state.organelles
    : { ...state.organelles, [current.organelle]: current.toLevel };
}

/**
 * Ce que l'on prévoit de la file, dans l'ordre : chaque chantier démarre quand le précédent
 * s'achève, avec la durée qu'il aura alors, les chantiers d'avant faits (un Noyau monté rend la
 * suite plus rapide). Si rien d'autre ne change d'ici là (une évolution, une aide de
 * l'alliance), c'est exactement ce que fera le moteur.
 */
export function queueSchedule(state: PlayerState): QueuedPlan[] {
  let at = state.construction?.endsAt ?? state.now;
  let organelles = afterCurrent(state);
  return state.buildQueue.map((entry) => {
    const durationMs = levelDuration({ ...state, organelles }, entry.organelle, entry.toLevel);
    const startsAt = at;
    at += durationMs;
    organelles = { ...organelles, [entry.organelle]: entry.toLevel };
    return { ...entry, durationMs, startsAt, endsAt: at };
  });
}

export function queuedDuration(
  state: PlayerState,
  organelle: OrganelleId,
  toLevel: number,
): number {
  let organelles = afterCurrent(state);
  for (const entry of state.buildQueue) {
    organelles = { ...organelles, [entry.organelle]: entry.toLevel };
  }
  return levelDuration({ ...state, organelles }, organelle, toLevel);
}

/** Vrai si un chantier de plus peut attendre dans la file. */
export function queueHasRoom(state: PlayerState): boolean {
  return state.tier >= BALANCE.buildQueue.tier && state.buildQueue.length < BALANCE.buildQueue.size;
}

/** Vrai au-delà du niveau d'origine : les rangs supérieurs, longs et chers, pour les plus assidus. */
export function isHigherLevel(organelle: OrganelleId, level: number): boolean {
  return level > BALANCE.organelles[organelle].maxLevel;
}

/** Les rythmes d'une grandeur qui grandit de niveau en niveau : prix et réserve, ou durées. */
type Rates = Readonly<Record<"origin" | "higher" | "late", number>>;

const NO_LATE = Number.POSITIVE_INFINITY;

/** Le premier rang du second temps des rangs supérieurs (lot 3) ; jamais s'il n'y en a pas. */
function lateFrom(): number {
  return BALANCE.higherRanks.late?.fromLevel ?? NO_LATE;
}

/**
 * Combien des niveaux de `from` (exclu) à `to` (compris) tombent dans chaque temps : jusqu'au
 * niveau maximum d'origine, puis les rangs supérieurs jusqu'à la veille du second temps, puis
 * le second temps.
 */
function levelsIn(from: number, to: number, maxLevel: number): Rates {
  const span = (low: number, high: number): number =>
    Math.max(0, Math.min(to, high) - Math.max(from, low));
  const late = lateFrom() - 1;
  return {
    origin: span(0, maxLevel),
    higher: span(maxLevel, late),
    late: span(Math.max(maxLevel, late), NO_LATE),
  };
}

/**
 * Grandit de niveau en niveau, de `from` à `to` : au rythme d'origine jusqu'au niveau maximum
 * d'origine, puis au rythme des rangs supérieurs, puis à celui de leur second temps.
 */
function growLevels(
  base: number,
  rates: Rates,
  from: number,
  to: number,
  maxLevel: number,
): number {
  const steps = levelsIn(from, to, maxLevel);
  return grow(
    grow(grow(base, rates.origin, steps.origin), rates.higher, steps.higher),
    rates.late,
    steps.late,
  );
}

/** Les rythmes des prix et de la réserve. */
function costRates(): Rates {
  const higher = BALANCE.higherRanks;
  return {
    origin: BALANCE.upgrade.costGrowthPercent,
    higher: higher.costGrowthPercent,
    late: higher.late?.costGrowthPercent ?? higher.costGrowthPercent,
  };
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

/**
 * La réserve ordinaire, en millionièmes d'unité : celle des organites et des bonus, sans la
 * réserve de départ. C'est à elle qu'on mesure ce qui manque le plus (ADR 0099, ADR 0141).
 */
export function ordinaryCapacity(state: PlayerState, resource: ResourceId): number {
  let units = BALANCE.baseStorage[resource];
  let higher = 0;
  let late = 0;
  let land = 0;
  for (const id of ORGANELLE_IDS) {
    const data = BALANCE.organelles[id];
    const effect = data.effect;
    if (effect.kind === "storage") {
      const level = state.organelles[id];
      units += effect.addPerLevel * Math.min(level, data.maxLevel);
      // Au-delà du niveau maximum d'origine, chaque niveau agrandit toute la réserve au même
      // rythme que grandissent les prix : ce qui s'achète tient toujours dans la réserve.
      const steps = levelsIn(0, Math.min(level, seaTop(id)), data.maxLevel);
      higher += steps.higher;
      late += steps.late;
      // Au rang de la terre ferme, la réserve double (ADR 0115, décision 6).
      land += Math.max(0, level - seaTop(id));
    }
  }
  const rates = costRates();
  const sea = grow(grow(units, rates.higher, higher), rates.late, late);
  const grown = grow(sea, BALANCE.apex.landRanks.storageGrowthPercent, land);
  return applyPercent(grown * MICRO, modifierPercent(state, "storage"));
}

/**
 * Quantité maximale stockable, en millionièmes d'unité. Les premiers jours de la saison, elle
 * garde en plus quelques heures de production (la réserve de départ, ADR 0141).
 */
export function capacity(state: PlayerState, resource: ResourceId): number {
  const ordinary = ordinaryCapacity(state, resource);
  const night = startReserveMs(state);
  return night === 0 ? ordinary : ordinary + productionRate(state, resource) * night;
}

/** Gain d'un toucher, en millionièmes d'unité. */
export function tapYield(): number {
  // Toujours le même : aucun organite, aucune mutation ne le change.
  return BALANCE.tap.yieldMilli * 1000;
}

/** Le prix ordinaire d'un niveau, sans bonus, en millionièmes : il grandit de rang en rang. */
function ordinaryPrice(organelle: OrganelleId, toLevel: number): SugarBricks {
  const data = BALANCE.organelles[organelle];
  const rates = costRates();
  return {
    sugar: growLevels(data.buildCost.sugar * MICRO, rates, 1, toLevel, data.maxLevel),
    bricks:
      toLevel <= 1
        ? data.buildCost.bricks * MICRO
        : growLevels(data.upgradeBricks * MICRO, rates, 2, toLevel, data.maxLevel),
  };
}

function firstPrice(organelle: OrganelleId, toLevel: number): SugarBricks | null {
  const first = BALANCE.organelles[organelle].firstBuild;
  if (first === undefined || toLevel > 1) return null;
  return { sugar: first.cost.sugar * MICRO, bricks: first.cost.bricks * MICRO };
}

/** Coût pour amener un organite au niveau `toLevel` (1 = construction), en millionièmes. */
export function levelCost(
  state: PlayerState,
  organelle: OrganelleId,
  toLevel: number,
): Readonly<Record<ResourceId, number>> {
  // Les premiers rangs du Noyau ont leur propre prix (ADR 0140).
  const { sugar, bricks } =
    organelle === "nucleus" && isEarlyNucleusRank(toLevel)
      ? earlyNucleusPrice(toLevel, ordinaryPrice(organelle, BALANCE.nucleusRule.regularFromRank))
      : (firstPrice(organelle, toLevel) ?? ordinaryPrice(organelle, toLevel));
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
  const higher = BALANCE.higherRanks;
  const rates = {
    origin: BALANCE.upgrade.timeGrowthPercent,
    higher: higher.timeGrowthPercent,
    late: higher.late?.timeGrowthPercent ?? higher.timeGrowthPercent,
  };
  const ordinary = (level: number): number =>
    growLevels(data.buildSeconds * 1000, rates, 1, level, data.maxLevel);
  // Les premiers rangs du Noyau ont leur propre durée (ADR 0140).
  const grown =
    organelle === "nucleus" && isEarlyNucleusRank(toLevel)
      ? earlyNucleusDuration(toLevel, ordinary(BALANCE.nucleusRule.regularFromRank))
      : toLevel <= 1 && data.firstBuild !== undefined
        ? data.firstBuild.seconds * 1000
        : ordinary(toLevel);
  // Un niveau supérieur est un vrai chantier : il dure au moins tant de minutes par rang.
  const ranks = levelsIn(0, toLevel, data.maxLevel);
  const minutes =
    ranks.higher * higher.minMinutesPerLevel +
    ranks.late * (higher.late?.minMinutesPerLevel ?? higher.minMinutesPerLevel);
  const floor = minutes * 60_000;
  return Math.max(1000, applyPercent(Math.max(grown, floor), modifierPercent(state, "buildTime")));
}
