/**
 * Le tournoi des APEX côté serveur (ADR 0111 ; spécification du tournoi, parties 4.2 et 11).
 *
 * Le moteur fait tout : l'entrée de chaque APEX à la fermeture (`freeze.ts`), le tournoi d'un
 * monde quand il est compté (`podium.ts`, avec `tournamentRecord`), et les rencontres d'un APEX
 * à la lecture (`apexMeetings`). Le serveur relit ce que la base garde (règle C-01) et choisit ce
 * qui sort : le classement du monde du joueur et ses propres rencontres, jamais l'entrée d'un
 * autre (règle B-18), jamais un identifiant de compte (règle C-09).
 */
import {
  apexMeetings,
  NO_PATHS,
  partyOf,
  seasonEndOf,
  tournamentFame,
  tournamentMeasure,
  worldTournament,
} from "@o27/core";
import type {
  BannerStanding,
  FoePaths,
  TournamentEntry,
  TournamentFame,
  TournamentMeasure,
  TournamentMeeting,
  TournamentUnit,
  WorldTournamentInput,
} from "@o27/core";
import { APEX_LINEAGES, BALANCE, BANNER_IDS, PATH_FORKS, PATH_IDS, TROOP_IDS } from "@o27/data";
import type { ApexLineage, BannerId } from "@o27/data";
import { isRecord, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";

export interface TournamentDeps {
  readonly db: DbClient;
  readonly clock: () => number;
  readonly seasonId: number;
  /** Début de la saison en cours, en millisecondes. */
  readonly seasonStart: number;
  /** La graine du monde : les organismes simulés en viennent (règle B-26). */
  readonly worldSeed: number;
  readonly log: (error: unknown) => void;
}

/** Une ligne du classement, telle qu'elle est gardée et lue : ni instant ni entrée. */
export interface StandingView {
  readonly slot: number;
  readonly name: string;
  readonly lineage: ApexLineage;
  readonly banner: BannerId | null;
  readonly human: boolean;
  readonly points: number;
  readonly won: number;
  readonly rank: number;
}

/** Le classement d'un monde, gardé sur sa ligne de `clotures_monde`. */
export interface TournamentStandings {
  /** Les organismes simulés ont joué (moins de 50 humains). */
  readonly simulated: boolean;
  /** Les places des humains du monde : de quoi refaire les mêmes participants à la lecture. */
  readonly humains: readonly number[];
  readonly standings: readonly StandingView[];
  readonly banners: readonly BannerStanding[];
}

/** Un combat d'une rencontre, du point de vue du joueur ; `won` : il l'a gagné. */
export interface CombatView {
  readonly force: number;
  readonly guard: number;
  readonly won: boolean;
}

/** Une rencontre du joueur : le premier combat, il attaque ; le second, il défend. */
export interface MeetingView {
  readonly opponent: number;
  /** Ses points et ceux d'en face ; ses troupes restantes et celles d'en face. */
  readonly points: readonly [number, number];
  readonly left: readonly [number, number];
  readonly combats: readonly [CombatView, CombatView];
}

/** Ce que lit le chemin `tournoi` (`null` : avant la fermeture, ou sans partie dans la clôture). */
export type TournamentView =
  | { readonly world: number; readonly counted: false }
  | {
      readonly world: number;
      readonly counted: true;
      readonly simulated: boolean;
      readonly standings: readonly StandingView[];
      readonly banners: readonly BannerStanding[];
      /** Le Hall of Fame du monde ; `null` si le monde a été compté sans tournoi. */
      readonly hallOfFame: Readonly<Record<string, unknown>> | null;
      /** La ligne du joueur ; `null` s'il n'est pas APEX. */
      readonly me: StandingView | null;
      readonly meetings: readonly MeetingView[];
    };

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const isLineage = (value: unknown): value is ApexLineage =>
  APEX_LINEAGES.some((lineage) => lineage === value);

const isBanner = (value: unknown): value is BannerId =>
  BANNER_IDS.some((banner) => banner === value);

/**
 * Ses cellules : des sortes connues, chacune un nombre. Une sorte absente compte zéro : une
 * entrée écrite avant l'arrivée d'une sorte nouvelle se relit toujours (règle B-20).
 */
function readParty(value: unknown): TournamentEntry["troops"] | null {
  if (!isRecord(value)) return null;
  const known = Object.entries(value).every(
    ([id, count]) => TROOP_IDS.some((troop) => troop === id) && isCount(count),
  );
  return known ? partyOf(value) : null;
}

/** Ses branches : des fourches connues, chacune une branche connue ou nulle ; absente, nulle. */
function readPaths(value: unknown): FoePaths | null {
  if (!isRecord(value)) return null;
  const known = Object.entries(value).every(
    ([fork, path]) =>
      PATH_FORKS.some((one) => one === fork) &&
      (path === null || PATH_IDS.some((one) => one === path)),
  );
  return known ? { ...NO_PATHS, ...(value as Partial<FoePaths>) } : null;
}

function readUnit(value: unknown): TournamentUnit | null {
  return isRecord(value) && isCount(value.attack) && isCount(value.defense)
    ? { attack: value.attack, defense: value.defense }
    : null;
}

/** Son identité : sa place, son espèce, sa lignée, sa bannière, sa sortie des eaux. */
function hasIdentity(value: Readonly<Record<string, unknown>>): boolean {
  return (
    isCount(value.slot) &&
    typeof value.name === "string" &&
    value.name.length <= 200 &&
    isLineage(value.lineage) &&
    (value.banner === null || isBanner(value.banner)) &&
    typeof value.human === "boolean" &&
    isCount(value.landedAt)
  );
}

/**
 * Une entrée du tournoi, telle que le serveur l'a écrite (`tournamentEntry`), vérifiée champ par
 * champ avant d'être jouée (règle C-01) ; `null` si elle est abîmée.
 */
export function readEntry(value: unknown): TournamentEntry | null {
  if (!isRecord(value) || !hasIdentity(value)) return null;
  const troops = readParty(value.troops);
  const paths = readPaths(value.paths);
  const apex = readUnit(value.apex);
  const hero = value.hero === null ? null : readUnit(value.hero);
  const { attackPercent, defensePercent, lossesPercent, wall } = value;
  if (
    troops === null ||
    paths === null ||
    apex === null ||
    (value.hero !== null && hero === null) ||
    typeof attackPercent !== "number" ||
    typeof defensePercent !== "number" ||
    typeof lossesPercent !== "number" ||
    ![attackPercent, defensePercent, lossesPercent].every(Number.isFinite) ||
    !isCount(wall)
  ) {
    return null;
  }
  return {
    ...(value as unknown as TournamentEntry),
    troops,
    paths,
    attackPercent,
    defensePercent,
    lossesPercent,
    wall,
    apex,
    hero,
  };
}

/** Les entrées relues de la base ; une entrée nulle (pas APEX) ou abîmée (journalisée) part. */
export function readEntries(rows: readonly unknown[], log: (error: unknown) => void) {
  const entries: TournamentEntry[] = [];
  for (const row of rows) {
    if (row === null || row === undefined) continue;
    const entry = readEntry(row);
    if (entry === null) log(unreadable("tournoi"));
    else entries.push(entry);
  }
  return entries;
}

/**
 * Ce que le compte d'un monde écrit pour le tournoi (`p_tournoi` de `ecrire_monde_compte`) : le
 * classement, sans instant ni entrée ; le Hall of Fame ; la mesure.
 */
export function tournamentRecord(input: WorldTournamentInput): {
  readonly classement: TournamentStandings;
  readonly palmares: TournamentFame;
  readonly mesure: TournamentMeasure;
} {
  const world = worldTournament(input);
  return {
    classement: {
      simulated: world.simulated,
      humains: [...new Set(input.humanSlots)].sort((a, b) => a - b),
      standings: world.standings.map((row) => ({
        slot: row.slot,
        name: row.name,
        lineage: row.lineage,
        banner: row.banner,
        human: row.human,
        points: row.points,
        won: row.won,
        rank: row.rank,
      })),
      banners: world.banners,
    },
    palmares: tournamentFame(world),
    mesure: tournamentMeasure(world),
  };
}

function isStanding(value: unknown): value is StandingView {
  return (
    isRecord(value) &&
    isCount(value.slot) &&
    typeof value.name === "string" &&
    isLineage(value.lineage) &&
    (value.banner === null || isBanner(value.banner)) &&
    typeof value.human === "boolean" &&
    isCount(value.points) &&
    isCount(value.won) &&
    isCount(value.rank)
  );
}

function isBannerStanding(value: unknown): value is BannerStanding {
  return (
    isRecord(value) &&
    isBanner(value.banner) &&
    isCount(value.points) &&
    isCount(value.apexes) &&
    isCount(value.best) &&
    isCount(value.rank)
  );
}

/** Le classement gardé, relu (règle C-01). */
function readStandings(value: unknown): TournamentStandings {
  if (
    !isRecord(value) ||
    typeof value.simulated !== "boolean" ||
    !Array.isArray(value.humains) ||
    !value.humains.every(isCount) ||
    !Array.isArray(value.standings) ||
    !value.standings.every(isStanding) ||
    !Array.isArray(value.banners) ||
    !value.banners.every(isBannerStanding)
  ) {
    throw unreadable("lire_tournoi");
  }
  return {
    simulated: value.simulated,
    humains: value.humains,
    standings: value.standings,
    banners: value.banners,
  };
}

/** Une rencontre, du point de vue du joueur (le premier de la rencontre). */
function meetingView(meeting: TournamentMeeting): MeetingView {
  const [attack, defence] = meeting.combats;
  return {
    opponent: meeting.slots[1],
    points: meeting.points,
    left: meeting.left,
    combats: [
      { force: attack.force, guard: attack.guard, won: attack.attackerWon },
      { force: defence.force, guard: defence.guard, won: !defence.attackerWon },
    ],
  };
}

function tournamentView(deps: TournamentDeps, data: unknown): TournamentView {
  if (!isRecord(data) || !isCount(data.monde) || data.monde < 1 || !isCount(data.place)) {
    throw unreadable("lire_tournoi");
  }
  const world = data.monde;
  if (data.classement === null) return { world, counted: false };
  const kept = readStandings(data.classement);
  if (!Array.isArray(data.entrees)) throw unreadable("lire_tournoi");
  const input = {
    entries: readEntries(data.entrees, deps.log),
    worldSeed: deps.worldSeed,
    seasonStart: deps.seasonStart,
    humanSlots: kept.humains,
  };
  const place = data.place;
  return {
    world,
    counted: true,
    simulated: kept.simulated,
    standings: kept.standings,
    banners: kept.banners,
    hallOfFame: isRecord(data.palmares) ? data.palmares : null,
    me: kept.standings.find((row) => row.slot === place && row.human) ?? null,
    meetings: input.entries.length === 0 ? [] : apexMeetings(input, place).map(meetingView),
  };
}

/**
 * Le chemin `tournoi` : après la fermeture, le tournoi du monde du joueur (`lire_tournoi`). Une
 * lecture, bornée à un monde (règles B-12, B-14) ; ses rencontres se refont par le moteur, le
 * coût d'un seul APEX (règle B-22).
 */
export async function readTournament(
  deps: TournamentDeps,
  playerId: string,
): Promise<GameResponse> {
  if (deps.clock() < seasonEndOf(deps.seasonStart)) {
    return json(200, { status: "done", tournament: null });
  }
  const { data, error } = await deps.db.rpc("lire_tournoi", {
    p_saison: deps.seasonId,
    p_joueur: playerId,
    p_taille_monde: BALANCE.world.organisms,
  });
  if (error !== null) {
    deps.log(error);
    return serverError();
  }
  if (data === null) return json(200, { status: "done", tournament: null });
  try {
    return json(200, { status: "done", tournament: tournamentView(deps, data) });
  } catch (failure) {
    deps.log(failure);
    return serverError();
  }
}
