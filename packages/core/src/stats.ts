/** Valeurs dérivées de l'état : production, stockage, coûts, durées. Entiers uniquement. */
import { BALANCE, HEROES, ORGANELLE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { HeroSlot, OrganelleId, ResourceId, StatId } from "@o27/data";
import { departing } from "./sortie-hero";
import { onLand } from "./apex";
import { alliancePercent } from "./banners";
import { heroHousePercent } from "./buildings";
import { companionPercent } from "./companion";
import { playerAnoxia } from "./events";
import { drillPercent } from "./drills";
import { evolutionPercent } from "./evolutions";
import { lineagePercent } from "./genes";
import { heroPercent, heroSlotBonus, heroTravelHundredths } from "./heroes";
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
 * Les pourcentages apportés à une statistique par toutes les sources sauf les héros : le Noyau,
 * les lignées, les évolutions exprimées, le compagnon,
 * l'alliance, les pouvoirs militaires, les branches des 27 chemins, chaque organite qui donne un
 * bonus par niveau, chaque mutation.
 */
function otherParts(state: PlayerState, stat: StatId): number[] {
  const parts = [
    nucleusPercent(state, stat),
    lineagePercent(state, stat),
    evolutionPercent(state, stat),
    companionPercent(state, stat),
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
function cappedHeroPart(hero: number, others: number): number {
  if (hero <= 0) return hero;
  const share = HEROES.maxArmySharePercent;
  const limit = Math.max(0, Math.floor(((100 + others) * share) / (100 - share)));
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

/**
 * Ce que le héros d'une place donne, pour l'écran : la statistique, sa force renforcée par la
 * recherche de sa place (`percent`), et ce qui en compte vraiment une fois le plafond de l'armée
 * appliqué (`counted`), ou, pour une réduction (un héros de mouvement), une fois le plancher de
 * la part des héros sur les trajets atteint. `null` si la place est vide.
 */
export function heroSlotBonusIn(
  state: PlayerState,
  slot: HeroSlot,
): { readonly stat: StatId; readonly percent: number; readonly counted: number } | null {
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) return null;
  const { stat, percent: strength } = heroSlotBonus(hero, owned, slot, state);
  const percent = strength + (slot === "offense" ? heroHousePercent(state, stat) : 0);
  if (percent < 0) return { stat, percent, counted: aboveFloor(state, stat, percent) };
  // Ce que le plafond retire est retiré de la force de la place, jamais de son bonus propre.
  const cut = Math.max(0, heroPercent(state, stat) - heroArmyPercent(state, stat));
  return { stat, percent, counted: percent > 0 ? Math.max(0, percent - cut) : percent };
}

/**
 * Ce qu'une réduction de la force d'un héros change vraiment, pour le pourcentage montré à l'écran
 * (`travelSteps`, `modifierPercent`), arrondi au pour cent entier. La part des héros sur les
 * trajets compte après le plancher des durées : elle compte en entier, sauf ce qui passe sous son
 * plancher à elle, une fois comptés les autres héros et les bonus propres. La durée réelle est
 * calculée par `travelMs`, toujours en deux pas, et peut s'en écarter de l'arrondi.
 */
function aboveFloor(state: PlayerState, stat: StatId, percent: number): number {
  const total = heroPercent(state, stat);
  const floor = HEROES.movementFloorPercent;
  if (total >= floor) return percent;
  return Math.min(0, Math.max(percent, floor - (total - percent)));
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

/**
 * Les statistiques dont les sources se multiplient : l'entretien (ADR 0093) et les durées
 * (propriétaire, 21/12/2026 : « ok pour tes recommandations », question 6, ADR 0145). Chaque
 * réduction se retire de ce que les autres ont laissé, et son chiffre dit ce qu'elle fait.
 */
const COMPOUNDED: ReadonlySet<StatId> = new Set<StatId>([
  "upkeep",
  "buildTime",
  "trainTime",
  "travelTime",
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

/**
 * Le pourcentage apporté à une statistique, toutes sources comptées, les héros compris. Les
 * sources s'additionnent, sauf pour l'entretien et les durées, où elles se multiplient
 * (`COMPOUNDED`). Une durée, un coût ou un entretien ne tombe jamais sous le quart : le
 * plancher vient après, comme un filet. Seule la part des héros sur les trajets passe ce
 * plancher (`travelSteps`).
 */
export function modifierPercent(state: PlayerState, stat: StatId): number {
  if (stat === "travelTime") return compoundPercent(travelSteps(state));
  const parts = modifierParts(state, stat);
  const total = COMPOUNDED.has(stat)
    ? compoundPercent(parts)
    : parts.reduce((sum, percent) => sum + percent, 0);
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
  return Math.max(
    1,
    Math.floor((power * 100) / (100 + modifierPercent(departing(state), "attack"))),
  );
}

/** Une force d'attaque, les bonus d'attaque de l'attaquant ajoutés (gènes, recherches). */
export function withAttackBonus(attacker: PlayerState, force: number): number {
  return applyPercent(force, modifierPercent(departing(attacker), "attack"));
}

/**
 * Durée d'un trajet dans l'océan, une fois comptés les gènes de mobilité et les héros. Toujours
 * deux pas : les autres sources, arrêtées au plancher des durées, puis la part des héros en
 * centièmes de pour cent (`heroTravelHundredths`), arrêtée à son plancher à elle, sur la durée
 * déjà réduite. Le pourcentage du héros n'est jamais arrondi : chaque niveau de Courant porteur
 * et chaque niveau d'un héros de mouvement raccourcissent un trajet ou le laissent tel quel, sans
 * jamais l'allonger (T1-64). `travelSteps` ne sert qu'à l'affichage (`modifierPercent`).
 */
export function travelMs(state: PlayerState, ms: number): number {
  const hero = Math.max(HEROES.movementFloorPercent * 100, heroTravelHundredths(state));
  const others = compoundPercent(otherParts(state, "travelTime"));
  const ground = applyPercent(ms, Math.max(BALANCE.modifierFloorPercent, others));
  return Math.max(1000, Math.floor((ground * (10_000 + hero)) / 10_000));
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

/**
 * Ce que l'on prévoit de la file, dans l'ordre : chaque chantier démarre quand le précédent
 * s'achève, avec la durée qu'il aura alors, les chantiers d'avant faits (un Noyau monté rend la
 * suite plus rapide). Si rien d'autre ne change d'ici là (une évolution, une aide de
 * l'alliance), c'est exactement ce que fera le moteur.
 */
export function queueSchedule(state: PlayerState): QueuedPlan[] {
  const current = state.construction;
  let at = current?.endsAt ?? state.now;
  let organelles =
    current === null
      ? state.organelles
      : { ...state.organelles, [current.organelle]: current.toLevel };
  return state.buildQueue.map((entry) => {
    const durationMs = levelDuration({ ...state, organelles }, entry.organelle, entry.toLevel);
    const startsAt = at;
    at += durationMs;
    organelles = { ...organelles, [entry.organelle]: entry.toLevel };
    return { ...entry, durationMs, startsAt, endsAt: at };
  });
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
      : ordinaryPrice(organelle, toLevel);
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
      : ordinary(toLevel);
  // Un niveau supérieur est un vrai chantier : il dure au moins tant de minutes par rang.
  const ranks = levelsIn(0, toLevel, data.maxLevel);
  const minutes =
    ranks.higher * higher.minMinutesPerLevel +
    ranks.late * (higher.late?.minMinutesPerLevel ?? higher.minMinutesPerLevel);
  const floor = minutes * 60_000;
  return Math.max(1000, applyPercent(Math.max(grown, floor), modifierPercent(state, "buildTime")));
}
