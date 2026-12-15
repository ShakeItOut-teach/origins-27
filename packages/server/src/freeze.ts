/**
 * La clôture de la saison (R-139, tâches A2 et A4 ; spécification fin de saison, partie 4.3) :
 * après la fermeture, chaque visite (`/etat`), chaque ordre (`/ordre`) et chaque lecture du
 * podium (`/podium`) fige d'abord un lot de parties du monde du joueur, ou, son monde déjà
 * compté, du premier monde pas encore compté ; même celles des joueurs qui dorment
 * (`play.ts`). Le moteur avance chaque partie jusqu'à la fin et calcule son résultat et sa clé
 * de classement ; la base ne fait que prendre, garder et trier (règle B-03).
 *
 * Une panne ici ne fait jamais échouer la requête du joueur : elle est écrite au journal, et la
 * requête continue. Une partie qui échoue reste dans la file ; après quelques essais, la base la
 * met de côté (règle B-28).
 *
 * Les parties figées d'une saison finie depuis plus de 30 jours sont effacées par lots, après la
 * réponse, au plus une fois par période et par instance du serveur.
 */
import {
  advance,
  DAY_MS,
  deserializeState,
  humanCard,
  museumPlate,
  seasonEndOf,
  seasonRankKey,
  seasonResult,
  serializeState,
  tournamentEntry,
  withCrowd,
} from "@o27/core";
import type { Crowd } from "@o27/core";
import { BALANCE, SEASON_CLOSING, SEASON_DAYS } from "@o27/data";
import { isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";

export interface FreezeDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly seasonId: number;
  /** Début de la saison en cours, en millisecondes. */
  readonly seasonStart: number;
  /**
   * La foule d'un monde de la saison : les parties figées la voient comme à la fermeture.
   * `null` si elle n'a pas pu être lue : le lot n'est alors pas figé.
   */
  readonly crowdOfWorld: (world: number) => Promise<Crowd | null>;
  readonly log: (error: unknown) => void;
}

/** Une partie prise dans la file, telle que la base la donne. */
export interface Taken {
  readonly player: string;
  readonly slot: number;
  readonly takenAt: number;
  readonly state: unknown;
  readonly version: number;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function readTaken(row: unknown): Taken | null {
  if (!isRecord(row) || typeof row.joueur !== "string") return null;
  const { place, prisLe, version } = row;
  if (!isCount(place) || !isCount(prisLe) || !isCount(version) || !isRecord(row.etat)) return null;
  return { player: row.joueur, slot: place, takenAt: prisLe, state: row.etat, version };
}

/** Le lot pris par la base : son monde et ses parties ; `null` si le joueur n'a pas de place. */
function readBatch(data: unknown): { world: number; taken: Taken[] } | null {
  if (data === null) return null;
  if (!isRecord(data) || !isCount(data.monde) || data.monde < 1 || !Array.isArray(data.lot)) {
    throw unreadable("prendre_lot_a_figer");
  }
  const taken = data.lot.map(readTaken);
  if (taken.some((entry) => entry === null)) throw unreadable("prendre_lot_a_figer");
  return { world: data.monde, taken: taken.filter((entry) => entry !== null) };
}

/**
 * Une partie figée à la fin, prête à écrire : la partie, son résultat, sa vitrine, sa planche, et
 * son entrée au tournoi des APEX (ADR 0111 ; nulle si elle n'a pas pris pied sur la terre ferme),
 * écrite dans le même appel (règle B-06).
 */
export function frozenRow(taken: Taken, world: number, crowd: Crowd, end: number) {
  const stored = deserializeState(JSON.stringify(taken.state));
  const state = withCrowd(stored, crowd);
  const frozen = advance(state, Math.max(end, state.now)).state;
  const result = seasonResult(frozen);
  return {
    joueur: taken.player,
    version: taken.version,
    etat: JSON.parse(serializeState(frozen)) as unknown,
    resultat: result,
    cle: seasonRankKey(result, { world, slot: taken.slot, takenAt: taken.takenAt }),
    carte: humanCard(frozen),
    planche: museumPlate(frozen),
    tournoi: tournamentEntry(frozen),
  };
}

async function freezeBatch(deps: FreezeDeps, playerId: string, end: number): Promise<void> {
  const now = deps.clock();
  const batch = readBatch(
    await mustCall(deps.db, "prendre_lot_a_figer", {
      p_saison: deps.seasonId,
      p_joueur: playerId,
      p_taille_monde: BALANCE.world.organisms,
      p_lot: SEASON_CLOSING.batch,
      p_essais: SEASON_CLOSING.attempts,
      p_reserve_secondes: SEASON_CLOSING.reserveSeconds,
      p_effacer_avant: purgeBefore(now),
    }),
  );
  if (batch === null || batch.taken.length === 0) return;
  // Sans la foule, les parties seraient figées seules au monde : le lot attend, réservé, et sera
  // repris (la panne est déjà au journal).
  const crowd = await deps.crowdOfWorld(batch.world);
  if (crowd === null) return;
  const rows = [];
  for (const taken of batch.taken) {
    // Une partie illisible ne bloque pas les autres : elle reste dans la file, puis de côté.
    try {
      rows.push(frozenRow(taken, batch.world, crowd, end));
    } catch (error) {
      deps.log(error);
    }
  }
  if (rows.length === 0) return;
  await mustCall(deps.db, "ecrire_lot_fige", {
    p_saison: deps.seasonId,
    p_debut: deps.seasonStart,
    p_lignes: rows,
  });
}

/**
 * Après la fermeture, fige d'abord un lot ; plus rien une fois la saison assez vieille pour être
 * effacée, sinon la file se remplirait à nouveau après l'effacement (B-13). Ne lance jamais
 * d'erreur.
 */
export async function freezeFirst(deps: FreezeDeps, playerId: string): Promise<void> {
  const end = seasonEndOf(deps.seasonStart);
  const now = deps.clock();
  if (now < end || now >= end + SEASON_CLOSING.keepDays * DAY_MS) return;
  try {
    await freezeBatch(deps, playerId, end);
  } catch (error) {
    deps.log(error);
  }
}

/** Toute saison commencée avant cette date est finie depuis plus que le délai de garde. */
export function purgeBefore(now: number): string {
  return new Date(now - (SEASON_DAYS + SEASON_CLOSING.keepDays) * DAY_MS).toISOString();
}

export interface Purge {
  /** L'effacement, s'il n'a pas été lancé depuis une période ; `null` sinon. */
  readonly due: () => Readonly<Record<string, unknown>> | null;
}

/** L'horloge de l'effacement d'une instance du serveur : au plus une fois par période. */
export function createPurge(clock: () => number): Purge {
  let last = Number.NEGATIVE_INFINITY;
  const every = SEASON_CLOSING.purgeEveryMinutes * 60_000;
  return {
    due() {
      const now = clock();
      if (now - last < every) return null;
      last = now;
      return { p_debut_avant: purgeBefore(now), p_limite: SEASON_CLOSING.purgeBatch };
    },
  };
}
