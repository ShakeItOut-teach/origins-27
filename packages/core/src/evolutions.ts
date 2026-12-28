/**
 * Les évolutions : des caractères que le Plasmide exprime (ADR 0104, décision 5A), niveau après niveau, contre des
 * ressources et du temps. Trois branches : combat, défense, récolte. Les douze s'expriment dans
 * toutes les saisons, avec le même effet partout : le tirage de saison « dormante / favorisée »
 * a été retiré (RJ-03, ADR 0069, décision 9) ; ce sont les fourches des 27 chemins qui font
 * qu'une saison ne se joue pas comme la précédente.
 */
import { BALANCE, EVOLUTION_IDS, RESOURCE_IDS } from "@o27/data";
import type { EvolutionId, ResourceId, StatId } from "@o27/data";
import { genomeLevel, genomeNeed, researchMs } from "./buildings";
import { MICRO } from "./types";
import type { EvolutionNeed, OrderErrorCode, OrganelleNeed, PlayerState, Step } from "./types";
import { openUndo } from "./undo-window";

/**
 * Les totaux par statistique, gardés tant que les évolutions du joueur ne changent pas : ce
 * calcul est demandé à chaque seconde de jeu. La clé est la liste des niveaux elle-même, seule
 * entrée du calcul (règle B-30).
 */
const totalsCache = new WeakMap<object, Partial<Record<StatId, number>>>();

/** Ce qui fixe la courbe du bonus des évolutions (ADR 0145). */
type BonusCurve = Pick<
  typeof BALANCE.research,
  "bonusGrowthPercent" | "bonusAnchorLevel" | "reductionFloorPercent"
>;

/**
 * `Σ G^k × 100^(top−1−k)` pour k de 0 à `levels − 1` : la somme des gains des `levels` premiers
 * niveaux, multipliée par `100^(top−1)` pour rester entière. Exacte, sans flottant.
 */
function scaledGains(growth: bigint, levels: number, top: number): bigint {
  let sum = 0n;
  let term = 100n ** BigInt(top - 1);
  for (let k = 0; k < levels; k++) {
    sum += term;
    // Exact tant que k < top − 1 ; au-delà, le terme suivant ne sert plus.
    term = (term * growth) / 100n;
  }
  return sum;
}

/**
 * Le bonus d'une évolution de `percentPerLevel` au niveau demandé. Le gain du niveau k vaut
 * `G^(k−1)` fois celui du niveau 1 (G = `bonusGrowthPercent` / 100), et le bonus au niveau
 * d'ancrage A vaut exactement `A × percentPerLevel` :
 * `bonus(n) = A × p × S(n) / S(A)`, avec `S(n) = 1 + G + … + G^(n−1)`.
 * Le rapport est calculé exactement en entiers, puis arrondi une seule fois au plus proche (un
 * demi s'éloigne de zéro). Une réduction s'arrête au plancher. Au niveau 0, rien (jamais un « −0 »).
 */
export function curvedBonus(percentPerLevel: number, level: number, curve: BonusCurve): number {
  if (level === 0 || percentPerLevel === 0) return 0;
  const anchor = curve.bonusAnchorLevel;
  const top = Math.max(level, anchor);
  const growth = BigInt(curve.bonusGrowthPercent);
  const above = BigInt(anchor * Math.abs(percentPerLevel)) * scaledGains(growth, level, top);
  const below = scaledGains(growth, anchor, top);
  const size = Number((2n * above + below) / (2n * below));
  if (percentPerLevel > 0 || size === 0) return size;
  return Math.max(-size, curve.reductionFloorPercent);
}

/**
 * Ce qu'une évolution donne à sa statistique, en pourcentage, au niveau demandé : le même effet
 * dans tous les mondes, sur la courbe de `BALANCE.research` (ADR 0145).
 */
export function evolutionBonus(id: EvolutionId, level: number): number {
  return curvedBonus(BALANCE.evolutions[id].percentPerLevel, level, BALANCE.research);
}

/** Ce que les évolutions exprimées ajoutent à une statistique, en pourcentage. */
export function evolutionPercent(state: PlayerState, stat: StatId): number {
  let totals = totalsCache.get(state.evolutions);
  if (totals === undefined) {
    totals = {};
    for (const id of EVOLUTION_IDS) {
      const level = state.evolutions[id];
      if (level === 0) continue;
      const stat = BALANCE.evolutions[id].stat;
      totals[stat] = (totals[stat] ?? 0) + evolutionBonus(id, level);
    }
    totalsCache.set(state.evolutions, totals);
  }
  return totals[stat] ?? 0;
}

export interface ResearchOffer {
  readonly toLevel: number;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  /** Ce qui empêche de lancer la recherche, s'il y a quelque chose. */
  readonly blocked: "maxLevel" | "needsEvolution" | "needsOrganelle" | null;
  /** Avec `needsOrganelle` : le Plasmide, au niveau que l'on veut exprimer. Vide sinon. */
  readonly missing: readonly OrganelleNeed[];
  readonly below: EvolutionNeed | null;
}

function grow(base: number, percent: number, times: number): number {
  let value = base;
  for (let i = 0; i < times; i++) value = Math.floor((value * percent) / 100);
  return value;
}

/**
 * Une évolution est-elle finie : au plus haut niveau, ou, pour une réduction, déjà au plancher de
 * la courbe (`reductionFloorPercent`) : un niveau de plus se paierait sans rien changer.
 */
function evolutionDone(evolution: EvolutionId, level: number): boolean {
  if (level >= BALANCE.research.maxLevel) return true;
  const floor = BALANCE.research.reductionFloorPercent;
  return (
    BALANCE.evolutions[evolution].percentPerLevel < 0 && evolutionBonus(evolution, level) <= floor
  );
}

export function evolutionBelow(id: EvolutionId): EvolutionId | null {
  const { branch } = BALANCE.evolutions[id];
  const line = EVOLUTION_IDS.filter((one) => BALANCE.evolutions[one].branch === branch);
  return line[line.indexOf(id) - 1] ?? null;
}

function needBelow(state: PlayerState, id: EvolutionId): EvolutionNeed | null {
  const evolution = evolutionBelow(id);
  const level = BALANCE.research.openLevel;
  if (evolution === null || state.evolutions[id] > 0) return null;
  if (state.research?.evolution === id) return null;
  return state.evolutions[evolution] < level ? { evolution, level } : null;
}

/** Ce que coûte le niveau suivant d'une évolution, et ce qui pourrait l'empêcher. */
export function researchOffer(state: PlayerState, evolution: EvolutionId): ResearchOffer {
  const rules = BALANCE.research;
  const data = BALANCE.evolutions[evolution];
  const level = state.evolutions[evolution];
  const toLevel = level + 1;
  // Le prix grandit à chaque niveau, jusqu'au plafond des données : le dernier niveau tient
  // toujours dans la réserve (ADR 0145, 21/12/2026).
  const price = (amount: number): number =>
    Math.min(grow(amount * MICRO, rules.costGrowthPercent, toLevel - 1), rules.maxPrice * MICRO);
  const raw = grow(data.seconds * 1000, rules.timeGrowthPercent, toLevel - 1);
  // Le Plasmide doit avoir au moins le niveau que l'on veut exprimer.
  const done = evolutionDone(evolution, level);
  const missing = !done && genomeLevel(state) < toLevel ? genomeNeed(toLevel) : [];
  let blocked: ResearchOffer["blocked"] = null;
  const below = needBelow(state, evolution);
  if (done) blocked = "maxLevel";
  else if (below !== null) blocked = "needsEvolution";
  else if (missing.length > 0) blocked = "needsOrganelle";
  return {
    toLevel,
    cost: {
      sugar: price(data.cost.sugar),
      bricks: price(data.cost.bricks),
      proteins: price(data.cost.proteins),
    },
    // Le Réticulum accélère la recherche.
    durationMs: researchMs(state, raw),
    blocked,
    missing,
    below,
  };
}

/** Somme des niveaux d'évolution exprimés : elle compte dans la puissance de la cellule. */
export function evolutionLevels(state: PlayerState): number {
  let total = 0;
  for (const id of EVOLUTION_IDS) total += state.evolutions[id];
  return total;
}

/** Exprimer le niveau suivant d'une évolution : le Plasmide n'en mène qu'une à la fois. */
export function research(
  state: PlayerState,
  evolution: EvolutionId,
): Step | { readonly error: OrderErrorCode; readonly missing?: readonly OrganelleNeed[] } {
  if (state.research !== null) return { error: "researching" };
  const offer = researchOffer(state, evolution);
  if (offer.blocked === "needsOrganelle") return { error: offer.blocked, missing: offer.missing };
  if (offer.blocked !== null) return { error: offer.blocked };
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) {
    return { error: "insufficient" };
  }
  const started: PlayerState = {
    ...state,
    resources: {
      sugar: state.resources.sugar - offer.cost.sugar,
      bricks: state.resources.bricks - offer.cost.bricks,
      proteins: state.resources.proteins - offer.cost.proteins,
    },
    research: { evolution, toLevel: offer.toLevel, endsAt: state.now + offer.durationMs },
  };
  const launched = { target: "research", what: evolution, level: offer.toLevel } as const;
  return {
    state: openUndo(started, launched, offer.cost),
    events: [{ type: "evolutionStarted", at: state.now, evolution, level: offer.toLevel }],
  };
}
