/**
 * Les évolutions : des caractères que le Plasmide exprime (ADR 0104, décision 5A), niveau après niveau, contre des
 * ressources et du temps. Trois branches : combat, défense, récolte. Les douze s'expriment dans
 * toutes les saisons, avec le même effet partout : le tirage de saison « dormante / favorisée »
 * a été retiré (RJ-03, ADR 0069, décision 9) ; ce sont les fourches des 27 chemins qui font
 * qu'une saison ne se joue pas comme la précédente.
 */
import { BALANCE, EVOLUTION_IDS, RESOURCE_IDS } from "@o27/data";
import type { EvolutionId, ResourceId, StatId } from "@o27/data";
import { genomeLevel, genomeNeed, researchSpeedPercent } from "./buildings";
import { MICRO } from "./types";
import type { OrderErrorCode, OrganelleNeed, PlayerState, Step } from "./types";
import { openUndo } from "./undo-window";

/**
 * Les totaux par statistique, gardés tant que les évolutions du joueur ne changent pas : ce
 * calcul est demandé à chaque seconde de jeu. La clé est la liste des niveaux elle-même, seule
 * entrée du calcul (règle B-30).
 */
const totalsCache = new WeakMap<object, Partial<Record<StatId, number>>>();

/**
 * Ce qu'une évolution donne à sa statistique, en pourcentage, au niveau demandé : le même effet
 * dans tous les mondes. Au niveau 0, rien (jamais un « −0 »).
 */
export function evolutionBonus(id: EvolutionId, level: number): number {
  return level === 0 ? 0 : BALANCE.evolutions[id].percentPerLevel * level;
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
  readonly blocked: "maxLevel" | "needsOrganelle" | null;
  /** Avec `needsOrganelle` : le Plasmide, au niveau que l'on veut exprimer. Vide sinon. */
  readonly missing: readonly OrganelleNeed[];
}

function grow(base: number, percent: number, times: number): number {
  let value = base;
  for (let i = 0; i < times; i++) value = Math.floor((value * percent) / 100);
  return value;
}

/** Ce que coûte le niveau suivant d'une évolution, et ce qui pourrait l'empêcher. */
export function researchOffer(state: PlayerState, evolution: EvolutionId): ResearchOffer {
  const rules = BALANCE.research;
  const data = BALANCE.evolutions[evolution];
  const level = state.evolutions[evolution];
  const toLevel = level + 1;
  const price = (amount: number): number =>
    grow(amount * MICRO, rules.costGrowthPercent, toLevel - 1);
  const raw = grow(data.seconds * 1000, rules.timeGrowthPercent, toLevel - 1);
  // Le Plasmide doit avoir au moins le niveau que l'on veut exprimer.
  const missing = level < rules.maxLevel && genomeLevel(state) < toLevel ? genomeNeed(toLevel) : [];
  let blocked: ResearchOffer["blocked"] = null;
  if (level >= rules.maxLevel) blocked = "maxLevel";
  else if (missing.length > 0) blocked = "needsOrganelle";
  return {
    toLevel,
    cost: {
      sugar: price(data.cost.sugar),
      bricks: price(data.cost.bricks),
      proteins: price(data.cost.proteins),
    },
    // Le Réticulum accélère la recherche.
    durationMs: Math.max(1000, Math.floor((raw * 100) / (100 + researchSpeedPercent(state)))),
    blocked,
    missing,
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
  return { state: openUndo(started, launched, offer.cost), events: [] };
}
