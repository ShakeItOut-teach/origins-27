/**
 * Les cellules filles encore fermées, que le Centrosome montre sous cadenas (ADR 0131) : celles
 * dont le niveau n'est pas encore acquis au Réticulum (ADR 0104, décision 6B ; ADR 0112). Rien
 * avant que la recherche des niveaux s'ouvre (règle F-03) ; les cellules des branches des
 * 27 chemins n'y sont jamais, leur branche les ouvre. Chaque niveau dit ce qui manque : les
 * organites à monter d'abord (`rankNeeds`), puis sa recherche, et sa fin si elle est en cours.
 */
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { pathOf } from "./paths";
import { rankAcquired, rankNeeds } from "./troop-ranks";
import type { OrganelleNeed, PlayerState } from "./types";
import { orderTier } from "./unlock";

export interface ClosedRank {
  readonly rank: number;
  readonly troops: readonly TroopId[];
  /** Les organites à monter pour ce niveau et ceux d'avant ; vide s'il ne reste que les recherches. */
  readonly missing: readonly OrganelleNeed[];
  /** La recherche de ce niveau, en cours au Réticulum : l'instant où elle finit ; `null` sinon. */
  readonly endsAt: number | null;
}

export function closedRanks(state: PlayerState): ClosedRank[] {
  if (orderTier("researchRank") > state.tier) return [];
  const byRank = new Map<number, TroopId[]>();
  for (const id of TROOP_IDS) {
    const troop = BALANCE.troops[id];
    if (troop.tier > state.tier || pathOf(id) !== null || rankAcquired(state, id)) continue;
    byRank.set(troop.rank, [...(byRank.get(troop.rank) ?? []), id]);
  }
  return [...byRank]
    .sort(([one], [other]) => one - other)
    .map(([rank, troops]) => ({
      rank,
      troops,
      missing: rankNeeds(state, rank),
      endsAt: state.rankResearch?.rank === rank ? state.rankResearch.endsAt : null,
    }));
}
