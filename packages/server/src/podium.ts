/**
 * Le classement de la saison et le podium (R-139, tâche A4 ; spécification fin de saison, partie
 * 4.3, points 4 à 7). Après la fermeture, chaque requête qui a figé son lot (`freeze.ts`) fait
 * ensuite avancer la clôture d'un pas : compter un monde dont toutes les parties sont figées,
 * faire avancer le podium d'un monde à l'autre, ou numéroter un lot de rangs de la saison. Le
 * moteur compte (`worldTally`) ; la base ne fait que garder et trier par les clés (règle B-03).
 *
 * Comme le lot à figer, une panne ici ne fait jamais échouer la requête du joueur : elle est
 * écrite au journal et la requête continue. Deux appels à la base au plus. Le compte d'un monde
 * joue aussi son tournoi des APEX (ADR 0111, `tournament.ts`), écrit dans le même appel.
 */
import { DAY_MS, PODIUM_KINDS, seasonEndOf, worldTally } from "@o27/core";
import type { CountedPlayer, SeasonResult, TournamentEntry } from "@o27/core";
import {
  APEX_LINEAGES,
  BALANCE,
  BANNER_IDS,
  GENE_FAMILIES,
  MUTATION_IDS,
  RANKING_IDS,
  SEASON_CLOSING,
} from "@o27/data";
import type { ApexLineage, BannerId } from "@o27/data";
import { isRecord, mustCall, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import { readEntries, tournamentRecord } from "./tournament";

export interface PodiumDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly seasonId: number;
  /** Début de la saison en cours, en millisecondes. */
  readonly seasonStart: number;
  /** La graine du monde : les organismes simulés du tournoi des APEX en viennent. */
  readonly worldSeed: number;
  readonly log: (error: unknown) => void;
}

/** Ce que la base dit qu'une requête peut faire pour la clôture. */
type Step =
  | {
      readonly kind: "count";
      readonly world: number;
      readonly players: CountedPlayer[];
      /** Les entrées des APEX du monde, et les places de tous ses humains (ADR 0111). */
      readonly entries: TournamentEntry[];
      readonly humans: number[];
    }
  | { readonly kind: "advance" }
  | { readonly kind: "number" }
  | { readonly kind: "none" };

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const isLineage = (value: unknown): value is ApexLineage =>
  APEX_LINEAGES.some((lineage) => lineage === value);

const isBanner = (value: unknown): value is BannerId =>
  BANNER_IDS.some((banner) => banner === value);

const isFamily = (value: unknown): boolean =>
  isRecord(value) &&
  GENE_FAMILIES.some((family) => family === value.family) &&
  isCount(value.genes);

const isMutation = (value: unknown): boolean => MUTATION_IDS.some((id) => id === value);

/**
 * Le résultat d'une partie figée, tel que le serveur l'a écrit (`seasonResult`) : vérifié champ
 * par champ avant d'être compté (règle C-01).
 */
export function isSeasonResult(value: unknown): value is SeasonResult {
  return isRecord(value) && hasIdentity(value) && hasChoices(value) && hasScores(value.scores);
}

/** Son nom, sa place, sa bannière et sa sortie des eaux. */
function hasIdentity(value: Readonly<Record<string, unknown>>): boolean {
  return (
    typeof value.name === "string" &&
    isCount(value.slot) &&
    (value.banner === null || isBanner(value.banner)) &&
    typeof value.landed === "boolean" &&
    (value.landedDay === null || isCount(value.landedDay)) &&
    isLineage(value.lineage)
  );
}

/** Ses choix réalisés et ses troupes tuées. */
function hasChoices(value: Readonly<Record<string, unknown>>): boolean {
  return (
    Array.isArray(value.families) &&
    value.families.every(isFamily) &&
    Array.isArray(value.mutations) &&
    value.mutations.every(isMutation) &&
    isCount(value.zone) &&
    isCount(value.nucleus) &&
    isCount(value.kills)
  );
}

/** Un score fini pour chacun des six classements. */
function hasScores(scores: unknown): boolean {
  return (
    isRecord(scores) &&
    RANKING_IDS.every((id) => typeof scores[id] === "number" && Number.isFinite(scores[id]))
  );
}

/** Une partie figée du monde à compter ; illisible, elle reste hors du décompte (journalisée). */
function readCounted(row: unknown, world: number, log: (error: unknown) => void) {
  if (isRecord(row) && typeof row.joueur === "string" && typeof row.cle === "string") {
    const result: unknown = row.resultat;
    if (isSeasonResult(result) && /^[0-9]{1,80}$/.test(row.cle)) {
      return { player: row.joueur, world, key: row.cle, result };
    }
  }
  log(unreadable("monde_a_compter"));
  return null;
}

function readStep(data: unknown, log: (error: unknown) => void): Step {
  if (data === null) return { kind: "none" };
  if (!isRecord(data)) throw unreadable("monde_a_compter");
  switch (data.etat) {
    case "compter": {
      const { monde, lignes, humains } = data;
      if (!isCount(monde) || monde < 1 || !Array.isArray(lignes)) {
        throw unreadable("monde_a_compter");
      }
      // Sans les places des humains, le tournoi ne se compterait pas juste : le monde attend.
      if (!Array.isArray(humains) || !humains.every(isCount)) throw unreadable("monde_a_compter");
      const players = lignes
        .map((row: unknown) => readCounted(row, monde, log))
        .filter((entry) => entry !== null);
      const entries = readEntries(
        lignes.map((row: unknown) => (isRecord(row) ? row.tournoi : null)),
        log,
      );
      return { kind: "count", world: monde, players, entries, humans: humains };
    }
    case "avancer":
      return { kind: "advance" };
    case "numeroter":
      return { kind: "number" };
    case "fini":
      return { kind: "none" };
    default:
      throw unreadable("monde_a_compter");
  }
}

/** Ce que le podium lit, et ses places : les mêmes chiffres à chaque appel (`data`). */
const PODIUM_ARGS = {
  p_pas: SEASON_CLOSING.advanceWorlds,
  p_sortes: PODIUM_KINDS.map(({ kind, count }) => ({ sorte: kind, nombre: count })),
  p_joueurs: SEASON_CLOSING.podiumPlayers,
};

async function take(deps: PodiumDeps, step: Step): Promise<void> {
  const season = { p_saison: deps.seasonId };
  switch (step.kind) {
    case "count": {
      const tally = worldTally(step.players);
      await mustCall(deps.db, "ecrire_monde_compte", {
        ...season,
        p_monde: step.world,
        p_rangs: tally.ranks.map(({ player, rank }) => ({ joueur: player, rang: rank })),
        p_lignes: tally.lines.map(({ kind, key, entry }) => ({
          sorte: kind,
          cle: key,
          entree: entry,
        })),
        p_lignees: tally.lineages.map(({ lineage, count }) => ({ lignee: lineage, nombre: count })),
        p_essais: SEASON_CLOSING.attempts,
        ...PODIUM_ARGS,
        // Le tournoi des APEX du monde, joué par le moteur, écrit dans le même appel (B-06).
        p_tournoi: tournamentRecord({
          entries: step.entries,
          worldSeed: deps.worldSeed,
          seasonStart: deps.seasonStart,
          humanSlots: step.humans,
        }),
      });
      return;
    }
    case "advance":
      await mustCall(deps.db, "avancer_podium", { ...season, ...PODIUM_ARGS });
      return;
    case "number":
      await mustCall(deps.db, "numeroter_rangs", { ...season, p_lot: SEASON_CLOSING.rankBatch });
      return;
    case "none":
      return;
  }
}

/**
 * Après la fermeture, et après le lot à figer : un pas de la clôture. Plus rien une fois la
 * saison assez vieille pour être effacée. Ne lance jamais d'erreur.
 */
export async function countFirst(deps: PodiumDeps, playerId: string): Promise<void> {
  const end = seasonEndOf(deps.seasonStart);
  const now = deps.clock();
  if (now < end || now >= end + SEASON_CLOSING.keepDays * DAY_MS) return;
  try {
    const data = await mustCall(deps.db, "monde_a_compter", {
      p_saison: deps.seasonId,
      p_joueur: playerId,
      p_taille_monde: BALANCE.world.organisms,
      p_essais: SEASON_CLOSING.attempts,
    });
    await take(deps, readStep(data, deps.log));
  } catch (error) {
    deps.log(error);
  }
}

/**
 * Le chemin `podium` : un pas de la clôture, puis le podium (nul tant qu'il se compte) et la
 * ligne du joueur (son monde, ses rangs, son résultat ; nulle tant que sa partie n'est pas
 * figée). Ni identifiant de joueur ni clé dans la réponse (règle C-09).
 */
export async function readPodium(deps: PodiumDeps, playerId: string): Promise<GameResponse> {
  const { data, error } = await deps.db.rpc("lire_podium", {
    p_saison: deps.seasonId,
    p_joueur: playerId,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (!isRecord(data)) {
    deps.log(unreadable("lire_podium"));
    return serverError();
  }
  const podium = isRecord(data.podium) ? data.podium : null;
  const player = isRecord(data.joueur) ? data.joueur : null;
  return json(200, { status: "done", podium, player });
}
