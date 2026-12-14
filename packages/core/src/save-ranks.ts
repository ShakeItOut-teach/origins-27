/**
 * Les rangs des cellules filles dans la sauvegarde (version 26 de l’état, lot 3, ADR 0104) : le
 * dernier rang acquis, toujours écrit, et la recherche du rang suivant, écrite seulement quand elle
 * est en cours. Une forme inattendue est refusée (règle B-20).
 */
import { BALANCE } from "@o27/data";
import type { PlayerState, RankResearch } from "./types";

type Ranks = Pick<PlayerState, "troopRank" | "rankResearch">;

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Le plus haut rang que la table ouvre : celui du dernier rang recherché. */
const TOP = 1 + BALANCE.troopRanks.length;

export function writeRanks(state: PlayerState): { troopRank: number; rankResearch?: RankResearch } {
  const research = state.rankResearch;
  return {
    troopRank: state.troopRank,
    ...(research === null
      ? {}
      : { rankResearch: { rank: research.rank, endsAt: research.endsAt } }),
  };
}

/**
 * Avant la version 26, un rang s'ouvrait avec un palier : une partie qui avait atteint ce palier
 * garde ses rangs (règle « ne jamais retirer », B-20), et aucune recherche n'est en cours.
 */
function formerRank(raw: Readonly<Record<string, unknown>>): number {
  const tier = isCount(raw.tier) ? raw.tier : 0;
  return BALANCE.troopRanks.reduce(
    (rank, entry) => (entry.formerTier <= tier ? Math.max(rank, entry.rank) : rank),
    1,
  );
}

function readResearch(value: unknown, troopRank: number): RankResearch | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value) || value.rank !== troopRank + 1 || value.rank > TOP) {
    throw new TypeError("sauvegarde invalide : recherche d'un rang");
  }
  if (!isCount(value.endsAt)) throw new TypeError("sauvegarde invalide : recherche d'un rang");
  return { rank: value.rank, endsAt: value.endsAt };
}

export function readRanks(raw: Readonly<Record<string, unknown>>): Ranks {
  if (typeof raw.version !== "number" || raw.version < 26) {
    return { troopRank: formerRank(raw), rankResearch: null };
  }
  const rank = raw.troopRank;
  if (!isCount(rank) || rank < 1 || rank > TOP) {
    throw new TypeError("sauvegarde invalide : rang des cellules filles");
  }
  return { troopRank: rank, rankResearch: readResearch(raw.rankResearch, rank) };
}
