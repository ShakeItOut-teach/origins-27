/**
 * Le tournoi d'un monde (ADR 0111) : tous les APEX entrent ensemble à la fermeture (décision 6),
 * chacun rencontre chaque autre une fois (décision 1), et le classement se déduit des entrées. Le
 * serveur ne garde que les entrées ; le moteur refait le même classement partout (règle B-03).
 */
import { BANNER_IDS } from "@o27/data";
import type { ApexLineage, BannerId } from "@o27/data";
import { fighterMeeting, tournamentFighter } from "./tournament";
import { simulatedEntries, simulatedPlay } from "./tournament-simulated";
import type { TournamentEntry, TournamentMeeting } from "./tournament";

/** Ce que le tournoi d'un monde reçoit. */
export interface WorldTournamentInput {
  /** Les entrées des APEX humains du monde, dans n'importe quel ordre. */
  readonly entries: readonly TournamentEntry[];
  readonly worldSeed: number;
  /** Le début de la saison, en millisecondes. */
  readonly seasonStart: number;
  /** Les places tenues par des humains du monde, APEX ou non. */
  readonly humanSlots: readonly number[];
}

/** Une ligne du classement d'un monde. */
export interface TournamentStanding {
  readonly slot: number;
  readonly name: string;
  readonly lineage: ApexLineage;
  readonly banner: BannerId | null;
  readonly human: boolean;
  readonly landedAt: number;
  readonly points: number;
  /** Les rencontres gagnées (2 points ou plus). */
  readonly won: number;
  readonly rank: number;
}

/** Une alliance au tournoi : la somme des points de ses APEX humains (décision 4). */
export interface BannerStanding {
  readonly banner: BannerId;
  readonly points: number;
  /** Ses APEX humains. */
  readonly apexes: number;
  /** Le rang de son meilleur APEX. */
  readonly best: number;
  readonly rank: number;
}

export interface WorldTournament {
  readonly standings: readonly TournamentStanding[];
  /** Les alliances qui ont au moins un APEX humain, la gagnante d'abord. */
  readonly banners: readonly BannerStanding[];
  /** L'alliance qui gagne le monde ; `null` si aucune n'a d'APEX humain. */
  readonly winner: BannerStanding | null;
  /** Le meilleur APEX humain : celui du Hall of Fame. */
  readonly champion: TournamentStanding | null;
  /** Le nombre de rencontres jouées. */
  readonly meetings: number;
  /** Les organismes simulés ont joué : le monde avait moins de 50 humains. */
  readonly simulated: boolean;
  /** Les rencontres gagnées 3–0 ; les autres l'ont été 2–1. */
  readonly sweeps: number;
  /** Les rencontres où le dernier point s'est départagé à troupes restantes égales. */
  readonly tiedLast: number;
}

/**
 * Les APEX du tournoi, par place croissante ; une place n'entre qu'une fois. Les organismes
 * simulés s'y ajoutent sous le seuil d'humains (décision 9).
 */
function participants(input: WorldTournamentInput): {
  entries: TournamentEntry[];
  simulated: boolean;
} {
  const humans = new Set(input.humanSlots);
  const simulated = simulatedPlay(humans.size);
  const extra = simulated ? simulatedEntries(input.worldSeed, input.seasonStart, humans) : [];
  const bySlot = new Map<number, TournamentEntry>();
  for (const one of [...input.entries, ...extra].sort((a, b) => a.slot - b.slot)) {
    if (!bySlot.has(one.slot)) bySlot.set(one.slot, one);
  }
  return { entries: [...bySlot.values()], simulated };
}

/** Ce que donnent toutes les rencontres d'un monde. */
interface Played {
  readonly points: number[];
  readonly won: number[];
  readonly meetings: number;
  readonly sweeps: number;
  readonly tiedLast: number;
  /** `beat[i * n + j]` vaut 1 si le i-ème a gagné sa rencontre contre le j-ème. */
  readonly beat: Uint8Array;
}

/** Toutes les rencontres : les points de chacun, ses rencontres gagnées, et contre qui. */
function playAll(entries: readonly TournamentEntry[]): Played {
  const fighters = entries.map(tournamentFighter);
  const points = entries.map(() => 0);
  const won = entries.map(() => 0);
  const n = entries.length;
  const beat = new Uint8Array(n * n);
  let meetings = 0;
  let sweeps = 0;
  let tiedLast = 0;
  fighters.forEach((one, i) => {
    for (let j = i + 1; j < fighters.length; j++) {
      const other = fighters[j];
      if (other === undefined) continue;
      const meeting = fighterMeeting(one, other);
      meetings += 1;
      if (meeting.points[0] === 3 || meeting.points[1] === 3) sweeps += 1;
      if (meeting.left[0] === meeting.left[1]) tiedLast += 1;
      points[i] = (points[i] ?? 0) + meeting.points[0];
      points[j] = (points[j] ?? 0) + meeting.points[1];
      const [winner, loser] = meeting.points[0] >= 2 ? [i, j] : [j, i];
      won[winner] = (won[winner] ?? 0) + 1;
      beat[winner * n + loser] = 1;
    }
  });
  return { points, won, meetings, sweeps, tiedLast, beat };
}

/**
 * Les rencontres que chacun a gagnées contre ceux qui ont autant de points que lui. À deux
 * ex aequo, c'est exactement « celui qui a gagné leur rencontre » (ADR 0111, décision 8) ; à
 * trois ou plus, qui peuvent se battre en rond, on les compte (choix de Claude, spécification
 * du tournoi, partie 8).
 */
function winsAmongTied(played: Played): number[] {
  const n = played.points.length;
  return played.points.map((mine, i) => {
    let count = 0;
    for (let j = 0; j < n; j++) {
      if (j !== i && played.points[j] === mine) count += played.beat[i * n + j] ?? 0;
    }
    return count;
  });
}

/**
 * Le rang d'un APEX : le plus de points ; à égalité, les rencontres gagnées entre ex aequo,
 * puis le premier sorti des eaux, puis la plus petite place (ADR 0111, décision 8). Deux APEX
 * n'ont jamais le même rang.
 */
function byRank(
  one: { readonly row: TournamentStanding; readonly tied: number },
  other: { readonly row: TournamentStanding; readonly tied: number },
): number {
  return (
    other.row.points - one.row.points ||
    other.tied - one.tied ||
    one.row.landedAt - other.row.landedAt ||
    one.row.slot - other.row.slot
  );
}

/**
 * Le score des alliances : leurs APEX humains seulement (un organisme simulé ne compte jamais,
 * décision 9 ; un APEX sans alliance joue pour lui seul, décision 4). À égalité, la bannière
 * qui a l'APEX le mieux classé (choix de Claude, spécification du tournoi, partie 10) : deux APEX
 * n'ont jamais le même rang, deux bannières jamais la même place.
 */
function bannerStandings(standings: readonly TournamentStanding[]): BannerStanding[] {
  const rows: Omit<BannerStanding, "rank">[] = [];
  for (const banner of BANNER_IDS) {
    const members = standings.filter((row) => row.human && row.banner === banner);
    const first = members[0];
    if (first === undefined) continue;
    rows.push({
      banner,
      points: members.reduce((sum, row) => sum + row.points, 0),
      apexes: members.length,
      best: first.rank,
    });
  }
  return rows
    .sort((one, other) => other.points - one.points || one.best - other.best)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

/**
 * Les rencontres d'un APEX contre chacun des autres, de son point de vue, par place croissante :
 * ce que la page du tournoi lui montre. Les mêmes participants que `worldTournament`, donc
 * exactement ses points du classement ; vide si sa place n'est pas au tournoi. Une rencontre
 * par adversaire : le coût d'un seul APEX, jamais celui du monde (règle B-22).
 */
export function apexMeetings(input: WorldTournamentInput, slot: number): TournamentMeeting[] {
  const { entries } = participants(input);
  const mine = entries.find((one) => one.slot === slot);
  if (mine === undefined) return [];
  const me = tournamentFighter(mine);
  return entries
    .filter((other) => other.slot !== slot)
    .map((other) => fighterMeeting(me, tournamentFighter(other)));
}

/** Le tournoi d'un monde, à la fermeture. */
export function worldTournament(input: WorldTournamentInput): WorldTournament {
  const { entries, simulated } = participants(input);
  const played = playAll(entries);
  const { points, won, meetings, sweeps, tiedLast } = played;
  const tied = winsAmongTied(played);
  const rows = entries.map((one, index): TournamentStanding => ({
    slot: one.slot,
    name: one.name,
    lineage: one.lineage,
    banner: one.banner,
    human: one.human,
    landedAt: one.landedAt,
    points: points[index] ?? 0,
    won: won[index] ?? 0,
    rank: 0,
  }));
  const standings = rows
    .map((row, index) => ({ row, tied: tied[index] ?? 0 }))
    .sort(byRank)
    .map(({ row }, index) => ({ ...row, rank: index + 1 }));
  const banners = bannerStandings(standings);
  return {
    standings,
    banners,
    winner: banners[0] ?? null,
    champion: standings.find((row) => row.human) ?? null,
    meetings,
    simulated,
    sweeps,
    tiedLast,
  };
}
