/**
 * Ce que l'appareil retient des visites (au serveur, ou sur l'appareil sans serveur) :
 *
 * - le bilan du retour à raconter, gardé jusqu'à être vu ; deux retours avant de l'avoir vu n'en
 *   font qu'un ;
 * - le repère : l'instant à partir duquel un combat est neuf. Il part du début du premier bilan
 *   et ne recule jamais : un combat vu sur un autre appareil a déjà repoussé le cliché du serveur,
 *   donc le début du bilan suivant ;
 * - la sanction pas encore vue, qui suit toujours la dernière visite (R-142d) ;
 * - si la première visite a échoué : l'écran n'attend plus le serveur pour ouvrir le reste.
 */
import { stampPresence, summarizeAbsence, worthTelling } from "@o27/core";
import type { AbsenceNews, AbsenceSummary, PlayerState, Step, TroopTally } from "@o27/core";
import type {
  FriendRaidsRead,
  OrganelleId,
  RaidingFriendRead,
  ResourceId,
  SanctionNoticeRead,
  TroopId,
} from "@o27/data";
import { ORGANELLE_IDS, TROOP_IDS } from "@o27/data";
import type { Invited } from "./friendLink";

export interface Visits {
  readonly absence: AbsenceSummary | null;
  readonly sanction: SanctionNoticeRead | null;
  readonly raiding: readonly number[];
  readonly raiders: readonly RaidingFriendRead[];
  readonly friendChests: number;
  readonly friendRequests: number;
  readonly invited: Invited | null;
  /** `null` tant que la première visite n'a pas répondu : aucun combat n'est neuf. */
  readonly freshSince: number | null;
  readonly seenAt: number | null;
  /** Une visite a échoué avant toute réponse (hors ligne, panne). */
  readonly missed: boolean;
}

export const NO_VISIT: Visits = {
  absence: null,
  sanction: null,
  raiding: [],
  raiders: [],
  friendChests: 0,
  friendRequests: 0,
  invited: null,
  freshSince: null,
  seenAt: null,
  missed: false,
};

/** Vrai tant que la première visite n'a ni répondu ni échoué : on ne sait pas encore quoi ouvrir. */
export function awaitsFirstVisit(visits: Visits): boolean {
  return visits.freshSince === null && !visits.missed;
}

/** Une visite a échoué : rien n'est neuf tant que le serveur n'a pas répondu, le reste passe. */
export function visitMissed(visits: Visits): Visits {
  return { ...visits, missed: true };
}

const NOTHING = { sugar: 0, bricks: 0, proteins: 0 } as const;

/** Chaque sorte de cellule fille, aucune nulle part. */
function noTroops(): Record<TroopId, TroopTally> {
  const troops: Partial<Record<TroopId, TroopTally>> = {};
  for (const id of TROOP_IDS) troops[id] = { home: 0, away: 0, lost: 0 };
  return troops as Record<TroopId, TroopTally>;
}

/**
 * Un bilan d'un serveur d'avant le cliché de présence n'a ni pertes, ni combats envoyés, ni
 * cellules par sorte (règle C-16) : on les tient pour nuls, et le départ se tire de la durée.
 */
export function completeAbsence(news: AbsenceNews, now: number): AbsenceSummary {
  return {
    ...news,
    since: news.since ?? now - news.elapsedMs,
    lost: news.lost ?? NOTHING,
    raidsWon: news.raidsWon ?? 0,
    raidsLost: news.raidsLost ?? 0,
    escortsFought: news.escortsFought ?? 0,
    lostOther: news.lostOther ?? 0,
    troops: news.troops ?? noTroops(),
  };
}

function add(
  a: Readonly<Record<ResourceId, number>>,
  b: Readonly<Record<ResourceId, number>>,
): Record<ResourceId, number> {
  return {
    sugar: a.sugar + b.sugar,
    bricks: a.bricks + b.bricks,
    proteins: a.proteins + b.proteins,
  };
}

/** Les chantiers finis des deux bilans : chaque organite une fois, à son plus haut niveau. */
function latestBuilds(
  older: AbsenceSummary["constructionsDone"],
  newer: AbsenceSummary["constructionsDone"],
): AbsenceSummary["constructionsDone"] {
  const levels = new Map<OrganelleId, number>();
  for (const done of [...older, ...newer]) {
    levels.set(done.organelle, Math.max(levels.get(done.organelle) ?? 0, done.level));
  }
  return ORGANELLE_IDS.flatMap((organelle) => {
    const level = levels.get(organelle);
    return level === undefined ? [] : [{ organelle, level }];
  });
}

/** Les cellules : où le dernier bilan les trouve, et toutes celles tombées. */
function laterTroops(older: AbsenceSummary, newer: AbsenceSummary): AbsenceSummary["troops"] {
  const troops = noTroops();
  for (const id of TROOP_IDS) {
    troops[id] = { ...newer.troops[id], lost: older.troops[id].lost + newer.troops[id].lost };
  }
  return troops;
}

/**
 * Deux bilans pas encore vus, l'un après l'autre : du premier départ au dernier retour. Les
 * gains, les pertes et les combats s'additionnent ; les cellules sont où le dernier les trouve.
 */
export function mergeAbsence(older: AbsenceSummary, newer: AbsenceSummary): AbsenceSummary {
  const since = Math.min(older.since, newer.since);
  const end = Math.max(older.since + older.elapsedMs, newer.since + newer.elapsedMs);
  return {
    since,
    elapsedMs: end - since,
    gained: add(older.gained, newer.gained),
    lost: add(older.lost, newer.lost),
    constructionsDone: latestBuilds(older.constructionsDone, newer.constructionsDone),
    tiersReached: [...new Set([...older.tiersReached, ...newer.tiersReached])].sort(
      (a, b) => a - b,
    ),
    expeditionsBack: older.expeditionsBack + newer.expeditionsBack,
    attacksRepelled: older.attacksRepelled + newer.attacksRepelled,
    attacksSuffered: older.attacksSuffered + newer.attacksSuffered,
    raidsWon: older.raidsWon + newer.raidsWon,
    raidsLost: older.raidsLost + newer.raidsLost,
    escortsFought: older.escortsFought + newer.escortsFought,
    troopsStarved: older.troopsStarved + newer.troopsStarved,
    lostOther: older.lostOther + newer.lostOther,
    troops: laterTroops(older, newer),
  };
}

/** Le repère avance au début du bilan reçu, sans jamais reculer. */
function freshFrom(visits: Visits, since: number): number {
  return Math.max(visits.freshSince ?? since, since);
}

/** Le bilan à raconter : celui qui attendait, et le nouveau s'il vaut d'être raconté. */
function told(visits: Visits, summary: AbsenceSummary): AbsenceSummary | null {
  if (!worthTelling(summary)) return visits.absence;
  return visits.absence === null ? summary : mergeAbsence(visits.absence, summary);
}

function heardRaids(
  { raiding, raiders }: Visits,
  sent: FriendRaidsRead | null | undefined,
  tell: boolean,
  closed: readonly number[],
): Pick<Visits, "raiding" | "raiders"> {
  if (sent === null) return { raiding, raiders };
  if (!tell) return { raiding: sent?.raiding ?? [], raiders };
  const open = (sent?.raidedBy ?? []).filter(({ id }) => !closed.includes(id));
  const front = raiders[0]?.id;
  return {
    raiding: sent?.raiding ?? [],
    raiders: [...open.filter(({ id }) => id === front), ...open.filter(({ id }) => id !== front)],
  };
}

/**
 * Une visite au serveur a répondu. `tell` : faux quand le joueur était là — la visite du départ
 * (la page se cache) et le suivi des combats joués chez le serveur — : elle ne pose que le
 * cliché et avance le repère, il n'y a rien à lui raconter.
 */
export function heardVisit(
  visits: Visits,
  reply: {
    readonly state: PlayerState;
    readonly absence: AbsenceNews | null;
    readonly sanction?: SanctionNoticeRead | null;
    readonly friendRaids?: FriendRaidsRead | null;
    readonly friendChests?: number | null;
    readonly friendRequests?: number | null;
    readonly invited?: Invited | null;
  },
  tell: boolean,
  closed: readonly number[] = [],
): Visits {
  const heard = {
    ...visits,
    sanction: reply.sanction ?? null,
    friendChests: reply.friendChests === null ? visits.friendChests : (reply.friendChests ?? 0),
    friendRequests:
      reply.friendRequests === null ? visits.friendRequests : (reply.friendRequests ?? 0),
    invited: reply.invited ?? visits.invited,
    ...heardRaids(visits, reply.friendRaids, tell, closed),
  };
  if (reply.absence === null)
    return {
      ...heard,
      freshSince: visits.freshSince ?? Math.min(visits.seenAt ?? reply.state.now, reply.state.now),
    };
  const summary = completeAbsence(reply.absence, reply.state.now);
  return {
    ...heard,
    absence: tell ? told(visits, summary) : visits.absence,
    freshSince: freshFrom(visits, summary.since),
  };
}

/**
 * Sans serveur, l'appareil raconte depuis la dernière présence (`before`, la partie avant le
 * pas de jeu, sert de départ si elle n'a pas de cliché), puis pose le cliché, comme le serveur
 * à chaque visite : un bilan vu ne revient pas.
 */
export function localVisit(visits: Visits, before: PlayerState, step: Step): [Visits, Step] {
  const summary = summarizeAbsence(step.state, before);
  return [
    { ...visits, absence: told(visits, summary), freshSince: freshFrom(visits, summary.since) },
    { ...step, state: stampPresence(step.state, step.state.now) },
  ];
}

/** Le bilan a été vu : il s'efface. */
export function absenceSeen(visits: Visits): Visits {
  return { ...visits, absence: null };
}

export function raiderClosed(visits: Visits, id: number): Visits {
  return { ...visits, raiders: visits.raiders.filter((friend) => friend.id !== id) };
}
