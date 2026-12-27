/**
 * Le tournoi des APEX, tel que le chemin `tournoi` l'envoie (ADR 0111 ; spécification du tournoi,
 * partie 11) : `{ status: "done", tournament }`, où `tournament` est nul tant que la partie du
 * joueur n'est pas figée, `{ world, counted: false }` tant que le monde se compte, puis le
 * classement du monde, ses alliances, son Hall of Fame et les rencontres du joueur. Relu champ par champ (règle
 * C-01) : une lignée ou une bannière inconnue, un nombre abîmé, et la ligne est écartée.
 */
import { specimenAt, readTournamentFame } from "@o27/core";
import type { ApexArmy, OrganismName, ThirdPointReason, TournamentFame } from "@o27/core";
import { APEX_LINEAGES, BANNER_IDS } from "@o27/data";
import type { ApexLineage, BannerId } from "@o27/data";
import { isRecord, rows, text } from "./read";
import { readApexArmy } from "./tournament-army";

/** Une ligne du classement des APEX du monde. */
export interface StandingRow {
  readonly slot: number;
  readonly name: OrganismName;
  readonly lineage: ApexLineage;
  readonly banner: BannerId | null;
  /** Faux pour un organisme de l'océan sorti des eaux. */
  readonly human: boolean;
  readonly points: number;
  readonly won: number;
  readonly rank: number;
}

/** Une alliance au tournoi : la somme des points de ses APEX humains. */
export interface BannerRow {
  readonly banner: BannerId;
  readonly points: number;
  readonly apexes: number;
  readonly rank: number;
}

/** Un combat, du point de vue du joueur : sa force et la garde d'en face, et s'il l'a gagné. */
export interface CombatRow {
  readonly force: number;
  readonly guard: number;
  readonly won: boolean;
}

/** Une rencontre du joueur : le premier combat, il attaque ; le second, il défend. */
export interface MeetingRow {
  readonly opponent: number;
  /** Ses points, puis ceux d'en face. */
  readonly points: readonly [number, number];
  /** Ce qui reste de ses cellules filles, puis de celles d'en face, les deux combats additionnés. */
  readonly left: readonly [number, number];
  readonly combats: readonly [CombatRow, CombatRow];
  /**
   * Le troisième point, tel que le moteur l'a donné : `mine`, il va au joueur ; `by`, pourquoi
   * (`left`, ce qui reste vaut plus ; `landing`, à égalité, le premier sorti des eaux ; `slot`,
   * sortis à la même heure, la plus petite place). L'écran ne le recalcule pas (règle F-01).
   */
  readonly third: { readonly mine: boolean; readonly by: ThirdPointReason };
}

export type TournamentReply =
  /** La partie du joueur n'est pas encore figée (ou la saison n'est pas close). */
  | { readonly kind: "waiting" }
  | { readonly kind: "counting"; readonly world: number }
  | {
      readonly kind: "counted";
      readonly world: number;
      /** Les organismes de l'océan ont joué : le monde avait peu d'espèces humaines. */
      readonly simulated: boolean;
      readonly standings: readonly StandingRow[];
      readonly banners: readonly BannerRow[];
      /** Le Hall of Fame du monde, tel que le serveur l'a gardé ; `null` s'il manque ou est abîmé. */
      readonly fame: TournamentFame | null;
      /** La ligne du joueur ; `null` s'il n'est pas APEX. */
      readonly me: StandingRow | null;
      /** Ce qui est entré au tournoi avec son APEX, figé à la fermeture ; `null` s'il n'est pas APEX. */
      readonly army: ApexArmy | null;
      readonly meetings: readonly MeetingRow[];
    };

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function oneOf<T extends string>(list: readonly T[], value: unknown): T | null {
  return list.find((item) => item === value) ?? null;
}

function readStanding(row: Record<string, unknown>): StandingRow | null {
  const lineage = oneOf(APEX_LINEAGES, row.lineage);
  const banner = oneOf(BANNER_IDS, row.banner);
  const { slot, points, won, rank } = row;
  if (
    lineage === null ||
    (row.banner !== null && banner === null) ||
    text(row.name) === "" ||
    typeof row.human !== "boolean" ||
    !isCount(slot) ||
    !isCount(points) ||
    !isCount(won) ||
    !isCount(rank) ||
    rank < 1
  ) {
    return null;
  }
  const { human } = row;
  const name = human ? text(row.name) : specimenAt(slot);
  return { slot, name, lineage, banner, human, points, won, rank };
}

function readBanner(row: Record<string, unknown>): BannerRow | null {
  const banner = oneOf(BANNER_IDS, row.banner);
  const { points, apexes, rank } = row;
  if (banner === null || !isCount(points) || !isCount(apexes) || !isCount(rank) || rank < 1) {
    return null;
  }
  return { banner, points, apexes, rank };
}

function pair(value: unknown): readonly [number, number] | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const list: readonly unknown[] = value;
  const [one, other] = list;
  return isCount(one) && isCount(other) ? [one, other] : null;
}

function readCombat(value: unknown): CombatRow | null {
  if (!isRecord(value) || typeof value.won !== "boolean") return null;
  const { force, guard } = value;
  return isCount(force) && isCount(guard) ? { force, guard, won: value.won } : null;
}

const THIRD_REASONS: readonly ThirdPointReason[] = ["left", "landing", "slot"];

function readThird(value: unknown): MeetingRow["third"] | null {
  if (!isRecord(value) || typeof value.mine !== "boolean") return null;
  const by = oneOf(THIRD_REASONS, value.by);
  return by === null ? null : { mine: value.mine, by };
}

function readMeeting(row: Record<string, unknown>): MeetingRow | null {
  const points = pair(row.points);
  const third = readThird(row.third);
  const left = pair(row.left);
  const combats = Array.isArray(row.combats) ? row.combats.map(readCombat) : [];
  const [attack, defence] = combats;
  if (
    !isCount(row.opponent) ||
    points === null ||
    left === null ||
    third === null ||
    combats.length !== 2 ||
    attack === undefined ||
    attack === null ||
    defence === undefined ||
    defence === null
  ) {
    return null;
  }
  return { opponent: row.opponent, points, left, combats: [attack, defence], third };
}

function kept<T>(
  list: readonly Record<string, unknown>[],
  read: (row: Record<string, unknown>) => T | null,
) {
  return list.flatMap((row) => {
    const found = read(row);
    return found === null ? [] : [found];
  });
}

function readView(value: Record<string, unknown>): TournamentReply | null {
  const world = value.world;
  if (!isCount(world) || world < 1) return null;
  if (value.counted === false) return { kind: "counting", world };
  if (value.counted !== true) return null;
  const standings = kept(rows(value.standings), readStanding).sort((a, b) => a.rank - b.rank);
  const me = isRecord(value.me) ? readStanding(value.me) : null;
  return {
    kind: "counted",
    world,
    simulated: value.simulated === true,
    standings,
    banners: kept(rows(value.banners), readBanner).sort((a, b) => a.rank - b.rank),
    fame: readTournamentFame(value.hallOfFame),
    me,
    army: readApexArmy(value.army),
    meetings: kept(rows(value.meetings), readMeeting),
  };
}

/** La réponse du chemin `tournoi` ; `null` si elle n'en a pas la forme. */
export function readTournamentReply(payload: unknown): TournamentReply | null {
  if (!isRecord(payload) || payload.status !== "done") return null;
  if (payload.tournament === null) return { kind: "waiting" };
  return isRecord(payload.tournament) ? readView(payload.tournament) : null;
}

/** Faut-il redemander le tournoi ? Oui tant que la partie se fige ou que le monde se compte. */
export function tournamentPending(reply: TournamentReply): boolean {
  return reply.kind !== "counted";
}

/** Demande le tournoi au serveur ; `null` s'il ne répond pas, refuse, ou répond autre chose. */
export async function askTournament(
  call: (path: string, body: unknown) => Promise<Response>,
): Promise<TournamentReply | null> {
  try {
    const response = await call("tournoi", {});
    return response.ok ? readTournamentReply(await response.json()) : null;
  } catch {
    return null;
  }
}
