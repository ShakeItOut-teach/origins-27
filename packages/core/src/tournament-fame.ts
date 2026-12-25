/**
 * Le Hall of Fame d'un monde et sa mesure (ADR 0111, décisions 5 et 13 ; spécification du
 * tournoi, parties 11 et 12).
 *
 * Qui y entre (25A) : la bannière gagnante de chaque monde, avec ses APEX humains et leurs
 * points, et le meilleur APEX humain du tournoi. Il reste pour toujours (26B) : il ne garde donc
 * ni place ni instant, seulement le nom de l'espèce (fabriqué par le jeu), sa lignée et ses
 * points (règle C-09). Un organisme simulé n'y entre jamais.
 *
 * La mesure (règle C-17) : de quoi voir, monde par monde, si le tournoi est serré et si une
 * lignée écrase les autres.
 */
import { APEX_LINEAGES, BANNER_IDS } from "@o27/data";
import type { ApexLineage, BannerId } from "@o27/data";
import { readFameApex } from "./hall-of-fame";
import { WORLD_PLACES } from "./places";
import type { TournamentStanding, WorldTournament } from "./tournament-world";
import type { FameApex } from "./types";

export type { FameApex } from "./types";

export interface TournamentFame {
  /** La bannière qui gagne le monde, avec ses APEX humains par rang ; `null` sans alliance. */
  readonly winner: {
    readonly banner: BannerId;
    readonly points: number;
    readonly members: readonly FameApex[];
  } | null;
  /** Le meilleur APEX humain ; `null` sans APEX humain. */
  readonly champion: FameApex | null;
  /** Les APEX du tournoi. */
  readonly apexes: { readonly humans: number; readonly simulated: number };
}

export interface TournamentMeasure {
  /** Les APEX humains et simulés du tournoi. */
  readonly humans: number;
  readonly simulated: number;
  readonly simulatedPlayed: boolean;
  readonly meetings: number;
  /** Les rencontres gagnées 3–0, et celles gagnées 2–1. */
  readonly sweeps: number;
  readonly close: number;
  /** Les derniers points départagés à troupes restantes égales. */
  readonly tiedLast: number;
  /** Les points de la bannière gagnante, et son avance sur la deuxième (`null` : seule). */
  readonly winnerPoints: number | null;
  readonly gap: number | null;
  /** Les bannières qui ont au moins un APEX humain, et les APEX humains sans alliance. */
  readonly bannersScored: number;
  readonly unaligned: number;
  /** Par lignée, ses APEX humains et la somme de leurs points. */
  readonly lineages: readonly {
    readonly lineage: ApexLineage;
    readonly apexes: number;
    readonly points: number;
  }[];
}

function fameApex(row: TournamentStanding): FameApex {
  return {
    name: row.name,
    lineage: row.lineage,
    banner: row.banner,
    points: row.points,
    won: row.won,
    rank: row.rank,
  };
}

/** Ce qui entre au Hall of Fame pour un monde. */
export function tournamentFame(world: WorldTournament): TournamentFame {
  const humans = world.standings.filter((row) => row.human);
  const winner = world.winner;
  return {
    winner:
      winner === null
        ? null
        : {
            banner: winner.banner,
            points: winner.points,
            members: humans.filter((row) => row.banner === winner.banner).map(fameApex),
          },
    champion: world.champion === null ? null : fameApex(world.champion),
    apexes: { humans: humans.length, simulated: world.standings.length - humans.length },
  };
}

/** La mesure du tournoi d'un monde, sans donnée personnelle. */
export function tournamentMeasure(world: WorldTournament): TournamentMeasure {
  const humans = world.standings.filter((row) => row.human);
  const [first, second] = world.banners;
  const lineages = APEX_LINEAGES.map((lineage) => {
    const rows = humans.filter((row) => row.lineage === lineage);
    return { lineage, apexes: rows.length, points: rows.reduce((sum, row) => sum + row.points, 0) };
  }).filter((row) => row.apexes > 0);
  return {
    humans: humans.length,
    simulated: world.standings.length - humans.length,
    simulatedPlayed: world.simulated,
    meetings: world.meetings,
    sweeps: world.sweeps,
    close: world.meetings - world.sweeps,
    tiedLast: world.tiedLast,
    winnerPoints: first?.points ?? null,
    gap: first !== undefined && second !== undefined ? first.points - second.points : null,
    bannersScored: world.banners.length,
    unaligned: humans.filter((row) => row.banner === null).length,
    lineages,
  };
}

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBanner = (value: unknown): value is BannerId =>
  BANNER_IDS.some((banner) => banner === value);

/** La bannière gagnante relue ; `undefined` si elle est abîmée. */
function readFameWinner(raw: unknown): TournamentFame["winner"] | undefined {
  if (raw === null) return null;
  if (
    !isRecord(raw) ||
    !isBanner(raw.banner) ||
    !isCount(raw.points) ||
    !Array.isArray(raw.members) ||
    raw.members.length > WORLD_PLACES
  ) {
    return undefined;
  }
  const members = raw.members.map(readFameApex).filter((one) => one !== null);
  if (members.length !== raw.members.length) return undefined;
  return { banner: raw.banner, points: raw.points, members };
}

/**
 * Le Hall of Fame d'un monde, tel que la base le garde et que le chemin `tournoi` l'envoie,
 * relu champ par champ (règle C-01) : un champ inconnu ne passe pas, une valeur abîmée le rend
 * illisible (`null`). Le serveur et l'appareil le relisent de la même façon.
 */
export function readTournamentFame(raw: unknown): TournamentFame | null {
  if (!isRecord(raw) || !isRecord(raw.apexes)) return null;
  const { humans, simulated } = raw.apexes;
  const winner = readFameWinner(raw.winner);
  const champion = raw.champion === null ? null : readFameApex(raw.champion);
  if (
    !isCount(humans) ||
    !isCount(simulated) ||
    winner === undefined ||
    (raw.champion !== null && champion === null)
  ) {
    return null;
  }
  return { winner, champion, apexes: { humans, simulated } };
}
