/**
 * Le bilan d'une absence : ce qui s'est passé depuis la dernière fois que le joueur a été vu.
 *
 * Le point de départ est le cliché de présence (`PlayerState.presence`), posé par le serveur à
 * chaque ordre et à chaque visite, et par lui seul : un combat écrit dans la partie pendant
 * l'absence (la file des combats entre humains) ne le touche pas, et figure donc au bilan. Une
 * partie d'avant le cliché part de la partie chargée.
 *
 * Les ressources se comptent par les rapports (butins, pillages) et par la différence des deux
 * états (production, entretien, dépenses) : gagné moins perdu redonne exactement la différence.
 */
import { ORGANELLE_IDS, RESOURCE_IDS, TROOP_IDS } from "@o27/data";
import type { OrganelleId, ReportKind, ResourceId, TroopId } from "@o27/data";
import { partyOf } from "./hunt";
import type { PlayerState, Presence, Report } from "./types";

/** Une sorte de cellule fille au retour : à la maison, en route, tombées au combat. */
export interface TroopTally {
  readonly home: number;
  readonly away: number;
  readonly lost: number;
}

export interface AbsenceSummary {
  /** L'instant où le joueur a été vu pour la dernière fois. */
  readonly since: number;
  readonly elapsedMs: number;
  /** Ce qui est entré (butins, production), et ce qui est sorti (pillages, entretien), en millionièmes. */
  readonly gained: Readonly<Record<ResourceId, number>>;
  readonly lost: Readonly<Record<ResourceId, number>>;
  readonly constructionsDone: readonly {
    readonly organelle: OrganelleId;
    readonly level: number;
  }[];
  readonly tiersReached: readonly number[];
  /** Nombre de récoltes revenues avec leur butin. */
  readonly expeditionsBack: number;
  /** Attaques reçues : repoussées, et subies. */
  readonly attacksRepelled: number;
  readonly attacksSuffered: number;
  /** Attaques envoyées et rentrées : gagnées, et perdues. */
  readonly raidsWon: number;
  readonly raidsLost: number;
  /** Renforts rentrés d'un combat chez un allié. */
  readonly escortsFought: number;
  /** Cellules filles mortes de faim. */
  readonly troopsStarved: number;
  /** Chaque sorte de cellule fille : à la maison, en route, tombées au combat. */
  readonly troops: Readonly<Record<TroopId, TroopTally>>;
  /** Cellules tombées sans détail par sorte (chasses, Léviathan, renforts, rapports anciens). */
  readonly lostOther: number;
}

/** Le joueur est là (un ordre, une visite) : on fige ce qu'il a, pour le prochain bilan. */
export function stampPresence(state: PlayerState, at: number): PlayerState {
  return {
    ...state,
    presence: {
      at,
      resources: { ...state.resources },
      organelles: { ...state.organelles },
      tier: state.tier,
    },
  };
}

/** Les rapports qui rapportent quelque chose quand ils sont gagnés. */
const LOOT_KINDS: readonly ReportKind[] = ["raid", "hunt", "harvest", "leviathan", "escort"];
/** Les rapports perdus où l'on se fait prendre quelque chose : une attaque, une frappe du Léviathan. */
const PILLAGE_KINDS: readonly ReportKind[] = ["defense", "leviathan"];

function count(reports: readonly Report[], kind: ReportKind, won: boolean): number {
  return reports.filter((report) => report.kind === kind && report.won === won).length;
}

function resourceFlows(
  reports: readonly Report[],
  start: Presence,
  after: PlayerState,
): Pick<AbsenceSummary, "gained" | "lost"> {
  const gained = { sugar: 0, bricks: 0, proteins: 0 };
  const lost = { sugar: 0, bricks: 0, proteins: 0 };
  for (const id of RESOURCE_IDS) {
    let loot = 0;
    let pillaged = 0;
    for (const report of reports) {
      if (report.won && LOOT_KINDS.includes(report.kind)) loot += report[id];
      if (!report.won && PILLAGE_KINDS.includes(report.kind)) pillaged += report[id];
    }
    // Le reste : production, entretien, dépenses, ce qui n'a pas de rapport.
    const rest = after.resources[id] - start.resources[id] - loot + pillaged;
    gained[id] = loot + Math.max(0, rest);
    lost[id] = pillaged + Math.max(0, -rest);
  }
  return { gained, lost };
}

/** Les cellules encore dehors : chasse, attaque, renforts, moins celles déjà tombées. */
function troopsAway(after: PlayerState): Record<TroopId, number> {
  const away = partyOf();
  const parties = [
    after.hunt === null ? null : { party: after.hunt.party, losses: after.hunt.outcome?.losses },
    after.raid === null ? null : { party: after.raid.party, losses: after.raid.outcome?.losses },
    after.escort === null ? null : { party: after.escort.party, losses: after.escort.losses },
  ];
  for (const sortie of parties) {
    if (sortie === null) continue;
    for (const id of TROOP_IDS) away[id] += sortie.party[id] - (sortie.losses?.[id] ?? 0);
  }
  return away;
}

/**
 * Les cellules tombées. Le détail par sorte vient du combat, du côté du joueur ; un renfort, lui,
 * voit le combat du côté de l'allié : ses pertes n'ont pas de détail par sorte.
 */
function troopLosses(
  reports: readonly Report[],
): Pick<AbsenceSummary, "lostOther"> & { readonly byTroop: Record<TroopId, number> } {
  const byTroop = partyOf();
  let lostOther = 0;
  for (const report of reports) {
    if (report.kind === "famine") continue;
    const battle = report.kind === "escort" ? undefined : report.battle;
    if (battle === undefined) {
      lostOther += report.troops;
      continue;
    }
    for (const troop of battle[battle.mine].troops) byTroop[troop.troop] += troop.lost;
  }
  return { byTroop, lostOther };
}

function troopTallies(
  reports: readonly Report[],
  after: PlayerState,
): Pick<AbsenceSummary, "troops" | "lostOther"> {
  const away = troopsAway(after);
  const { byTroop, lostOther } = troopLosses(reports);
  const troops = Object.fromEntries(
    TROOP_IDS.map((id) => [id, { home: after.troops[id], away: away[id], lost: byTroop[id] }]),
  ) as Record<TroopId, TroopTally>;
  return { troops, lostOther };
}

/** Le cliché de la dernière présence ; à défaut (partie d'avant), la partie chargée. */
function startOf(after: PlayerState, fallback: PlayerState): Presence {
  return (
    after.presence ?? {
      at: fallback.now,
      resources: fallback.resources,
      organelles: fallback.organelles,
      tier: fallback.tier,
    }
  );
}

/**
 * Ce qui s'est passé depuis la dernière présence, pour l'écran du retour. `after` : la partie
 * à jour ; `fallback` : la partie chargée, qui sert de départ si `after` n'a pas de cliché.
 * Un rapport daté de l'instant même du cliché compte : un combat joué en retard par la file
 * prend l'heure de la partie, qui peut être celle du cliché.
 */
export function summarizeAbsence(after: PlayerState, fallback: PlayerState): AbsenceSummary {
  const start = startOf(after, fallback);
  const reports = after.reports.filter((report) => report.at >= start.at);
  const tiersReached: number[] = [];
  for (let tier = start.tier + 1; tier <= after.tier; tier += 1) tiersReached.push(tier);
  return {
    since: start.at,
    elapsedMs: Math.max(0, after.now - start.at),
    ...resourceFlows(reports, start, after),
    constructionsDone: ORGANELLE_IDS.flatMap((organelle) =>
      after.organelles[organelle] > start.organelles[organelle]
        ? [{ organelle, level: after.organelles[organelle] }]
        : [],
    ),
    tiersReached,
    expeditionsBack: reports.filter((report) => report.kind === "harvest").length,
    attacksRepelled: count(reports, "defense", true),
    attacksSuffered: count(reports, "defense", false),
    raidsWon: count(reports, "raid", true),
    raidsLost: count(reports, "raid", false),
    escortsFought: reports.filter((report) => report.kind === "escort").length,
    troopsStarved: reports.reduce(
      (total, report) => total + (report.kind === "famine" ? report.troops : 0),
      0,
    ),
    ...troopTallies(reports, after),
  };
}

/**
 * Un bilan, tel qu'un serveur d'avant peut l'envoyer : sans les champs venus avec le cliché de
 * présence. Un site plus récent que le serveur lit encore ses réponses (règle C-16).
 */
export type AbsenceNews = Omit<
  AbsenceSummary,
  "since" | "lost" | "raidsWon" | "raidsLost" | "escortsFought" | "troops" | "lostOther"
> &
  Partial<AbsenceSummary>;

function some(value: number | undefined): boolean {
  return (value ?? 0) > 0;
}

/**
 * Y a-t-il quelque chose à raconter ? Un combat, une cellule perdue ou morte de faim, un chantier
 * fini, un palier, une récolte rentrée. La production seule ne se raconte pas ; la durée ne
 * compte pas.
 */
export function worthTelling(summary: AbsenceNews): boolean {
  const fell = Object.values(summary.troops ?? {}).some((tally) => tally.lost > 0);
  return (
    fell ||
    summary.constructionsDone.length > 0 ||
    summary.tiersReached.length > 0 ||
    [
      summary.attacksRepelled,
      summary.attacksSuffered,
      summary.raidsWon,
      summary.raidsLost,
      summary.escortsFought,
      summary.troopsStarved,
      summary.lostOther,
      summary.expeditionsBack,
    ].some(some)
  );
}
