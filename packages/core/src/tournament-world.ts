/**
 * Le tournoi d'un monde (ADR 0111) : tous les APEX entrent ensemble à la fermeture (décision 6),
 * chacun rencontre chaque autre une fois (décision 1), et le classement se déduit des entrées. Le
 * serveur ne garde que les entrées ; le moteur refait le même classement partout (règle B-03).
 */
import type { ApexLineage, BannerId } from "@o27/data";
import { fighterMeeting, tournamentFighter } from "./tournament";
import type { TournamentEntry } from "./tournament";

/** Ce que le tournoi d'un monde reçoit. */
export interface WorldTournamentInput {
  /** Les entrées des APEX humains du monde, dans n'importe quel ordre. */
  readonly entries: readonly TournamentEntry[];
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

export interface WorldTournament {
  readonly standings: readonly TournamentStanding[];
  /** Le meilleur APEX humain : celui du Hall of Fame. */
  readonly champion: TournamentStanding | null;
  /** Le nombre de rencontres jouées. */
  readonly meetings: number;
}

/** Les APEX du tournoi, par place croissante ; une place n'entre qu'une fois. */
function participants(input: WorldTournamentInput): TournamentEntry[] {
  const bySlot = new Map<number, TournamentEntry>();
  for (const one of [...input.entries].sort((a, b) => a.slot - b.slot)) {
    if (!bySlot.has(one.slot)) bySlot.set(one.slot, one);
  }
  return [...bySlot.values()];
}

/** Toutes les rencontres : les points de chacun et ses rencontres gagnées. */
function playAll(entries: readonly TournamentEntry[]): {
  points: number[];
  won: number[];
  meetings: number;
} {
  const fighters = entries.map(tournamentFighter);
  const points = entries.map(() => 0);
  const won = entries.map(() => 0);
  let meetings = 0;
  fighters.forEach((one, i) => {
    for (let j = i + 1; j < fighters.length; j++) {
      const other = fighters[j];
      if (other === undefined) continue;
      const meeting = fighterMeeting(one, other);
      meetings += 1;
      points[i] = (points[i] ?? 0) + meeting.points[0];
      points[j] = (points[j] ?? 0) + meeting.points[1];
      const winner = meeting.points[0] >= 2 ? i : j;
      won[winner] = (won[winner] ?? 0) + 1;
    }
  });
  return { points, won, meetings };
}

/**
 * Le rang d'un APEX : le plus de points, puis le premier sorti des eaux, puis la plus petite
 * place (ADR 0111, décision 8).
 */
function byRank(one: TournamentStanding, other: TournamentStanding): number {
  return other.points - one.points || one.landedAt - other.landedAt || one.slot - other.slot;
}

/** Le tournoi d'un monde, à la fermeture. */
export function worldTournament(input: WorldTournamentInput): WorldTournament {
  const entries = participants(input);
  const { points, won, meetings } = playAll(entries);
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
  const standings = rows.sort(byRank).map((row, index) => ({ ...row, rank: index + 1 }));
  return {
    standings,
    champion: standings.find((row) => row.human) ?? null,
    meetings,
  };
}
