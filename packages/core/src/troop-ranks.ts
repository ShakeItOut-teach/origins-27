/**
 * Les rangs des cellules filles (lot 3, ADR 0104, décision 6B) : plus de date pour les rangs 3, 4
 * et 5. Chaque rang demande des organites au bon niveau, puis une recherche au Réticulum, une à la
 * fois, dans l'ordre, à part des évolutions du Plasmide. Le rang 1 est toujours acquis.
 */
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, TroopId } from "@o27/data";
import { researchMs } from "./buildings";
import { awaitsRank } from "./open-organelles";
import { MICRO } from "./types";
import type { OrderErrorCode, OrganelleNeed, PlayerState, Step } from "./types";

/** Le joueur a-t-il le rang de cette cellule fille ? */
export function rankAcquired(state: PlayerState, troop: TroopId): boolean {
  return BALANCE.troops[troop].rank <= state.troopRank;
}

/**
 * Ce qui manque pour aller jusqu'au rang `rank` : les organites que demandent ses recherches et
 * celles d'avant, pas encore faites, chacun au plus haut niveau demandé. Vide si rien ne manque :
 * il ne reste alors que les recherches à lancer au Réticulum.
 */
export function rankNeeds(state: PlayerState, rank: number): OrganelleNeed[] {
  const needs = new Map<OrganelleId, number>();
  for (const entry of BALANCE.troopRanks) {
    if (entry.rank <= state.troopRank || entry.rank > rank) continue;
    for (const organelle of entry.organelles) {
      if (state.organelles[organelle] >= entry.level || awaitsRank(state, organelle)) continue;
      needs.set(organelle, Math.max(needs.get(organelle) ?? 0, entry.level));
    }
  }
  return [...needs].map(([organelle, level]) => ({ organelle, level }));
}

export interface RankResearchOffer {
  /** Le rang que la recherche ouvrirait : celui qui suit le dernier acquis. */
  readonly rank: number;
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  /** Ce qui empêche de lancer la recherche, s'il y a quelque chose. */
  readonly blocked: "maxLevel" | "needsOrganelle" | null;
  /** Avec `needsOrganelle` : les organites à monter, et le niveau qu'il leur faut. Vide sinon. */
  readonly missing: readonly OrganelleNeed[];
}

const NOTHING = { sugar: 0, bricks: 0, proteins: 0 } as const;

/** Ce que coûte la recherche du rang suivant, ce qu'elle dure, et ce qui pourrait l'empêcher. */
export function rankResearchOffer(state: PlayerState): RankResearchOffer {
  const rank = state.troopRank + 1;
  const rule = BALANCE.troopRanks.find((entry) => entry.rank === rank);
  if (rule === undefined) {
    return { rank, cost: NOTHING, durationMs: 0, blocked: "maxLevel", missing: [] };
  }
  const missing = rankNeeds(state, rank);
  return {
    rank,
    cost: {
      sugar: rule.cost.sugar * MICRO,
      bricks: rule.cost.bricks * MICRO,
      proteins: rule.cost.proteins * MICRO,
    },
    // Le Réticulum accélère la recherche, comme celle des évolutions.
    durationMs: researchMs(state, rule.hours * 3_600_000),
    blocked: missing.length > 0 ? "needsOrganelle" : null,
    missing,
  };
}

/** Lancer la recherche du rang suivant : payée d'avance, une seule à la fois. */
export function researchRank(
  state: PlayerState,
): Step | { readonly error: OrderErrorCode; readonly missing?: readonly OrganelleNeed[] } {
  if (state.rankResearch !== null) return { error: "researching" };
  const offer = rankResearchOffer(state);
  if (offer.blocked === "needsOrganelle") return { error: offer.blocked, missing: offer.missing };
  if (offer.blocked !== null) return { error: offer.blocked };
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) {
    return { error: "insufficient" };
  }
  const resources = { ...state.resources };
  for (const id of RESOURCE_IDS) resources[id] -= offer.cost[id];
  return {
    state: {
      ...state,
      resources,
      rankResearch: { rank: offer.rank, endsAt: state.now + offer.durationMs },
    },
    events: [],
  };
}

/** La recherche s'achève : le rang est acquis pour la saison. */
export function rankResearchDone(ready: PlayerState, at: number): Step {
  const research = ready.rankResearch;
  if (research === null) return { state: ready, events: [] };
  return {
    state: { ...ready, rankResearch: null, troopRank: Math.max(ready.troopRank, research.rank) },
    events: [{ type: "troopRankDone", at, rank: research.rank }],
  };
}
