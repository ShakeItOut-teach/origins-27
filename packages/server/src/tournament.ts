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
  apexArmy,
  apexMeetings,
  readTournamentFame,
  seasonEndOf,
  tournamentFame,
  tournamentMeasure,
  worldTournament,
} from "@o27/core";
import type {
  ApexArmy,
  BannerStanding,
  ThirdPointReason,
  TournamentFame,
  TournamentMeasure,
  TournamentEntry,
  TournamentMeeting,
  WorldTournamentInput,
} from "@o27/core";
import { BALANCE } from "@o27/data";
import { isRecord, unreadable } from "./db";
import type { DbClient } from "./db";
import { json, serverError } from "./http";
import type { GameResponse } from "./http";
import { readEntries, readStandings } from "./tournament-read";
import type { StandingView, TournamentStandings } from "./tournament-read";

export { readEntries, readEntry } from "./tournament-read";
export type { StandingView, TournamentStandings } from "./tournament-read";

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
  /**
   * Le troisième point, tel que le moteur l'a donné : `mine`, il va au joueur ; `by`, pourquoi
   * (`left` : les troupes restantes qui valent le plus ; à égalité, `landing` : le premier sorti
   * des eaux ; à la même heure, `slot` : la plus petite place). L'écran ne le recalcule pas.
   */
  readonly third: { readonly mine: boolean; readonly by: ThirdPointReason };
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
      /**
       * Le Hall of Fame du monde, relu par `readTournamentFame` ; `null` si le monde a été compté
       * sans tournoi, ou s'il est illisible (au journal).
       */
      readonly hallOfFame: TournamentFame | null;
      /** La ligne du joueur ; `null` s'il n'est pas APEX. */
      readonly me: StandingView | null;
      /**
       * Son armée figée, à dessiner (ADR 0116) : la sienne seulement, jamais celle d'un autre
       * (règle B-18) ; `null` s'il n'est pas APEX ou si son entrée est illisible.
       */
      readonly army: SentArmy | null;
      readonly meetings: readonly MeetingView[];
    };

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
    third: { mine: meeting.third.to === 0, by: meeting.third.by },
  };
}

const isPlace = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

/** Le Hall of Fame du monde, relu ; nul s'il n'y en a pas, nul et au journal s'il est abîmé. */
function worldFame(deps: TournamentDeps, value: unknown): TournamentFame | null {
  if (value === null || value === undefined) return null;
  const fame = readTournamentFame(value);
  if (fame === null) deps.log(unreadable("lire_tournoi"));
  return fame;
}

type SentArmy = ApexArmy & { readonly companion: null };

/** L'armée du joueur, depuis sa propre entrée seulement. */
function armyOf(entries: readonly TournamentEntry[], place: number): SentArmy | null {
  const mine = entries.find((entry) => entry.slot === place && entry.human);
  return mine === undefined ? null : { ...apexArmy(mine), companion: null };
}

function tournamentView(deps: TournamentDeps, data: unknown): TournamentView {
  if (!isRecord(data)) throw unreadable("lire_tournoi");
  const { monde: world, place } = data;
  if (!isPlace(world) || world < 1 || !isPlace(place)) throw unreadable("lire_tournoi");
  if (data.classement === null) return { world, counted: false };
  const kept = readStandings(data.classement);
  if (!Array.isArray(data.entrees)) throw unreadable("lire_tournoi");
  const input = {
    entries: readEntries(data.entrees, deps.log),
    worldSeed: deps.worldSeed,
    seasonStart: deps.seasonStart,
    humanSlots: kept.humains,
  };
  return {
    world,
    counted: true,
    simulated: kept.simulated,
    standings: kept.standings,
    banners: kept.banners,
    hallOfFame: worldFame(deps, data.palmares),
    me: kept.standings.find((row) => row.slot === place && row.human) ?? null,
    army: armyOf(input.entries, place),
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
