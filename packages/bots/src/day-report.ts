/**
 * Le récit d'une journée du joueur au rythme humain (sorti de human.ts, au-dessus du plafond de
 * lignes) : où il en est le soir, et ce que la journée a compté.
 */
import {
  allianceView,
  boostsKept,
  capacity,
  contestBoard,
  leagueOf,
  openTier,
  partySize,
  productionRate,
  ranking,
  researchOffer,
  seasonDay,
  techLevel,
  totalPower,
  upkeepRate,
  groupsOut,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { ALLIANCE_TECH_IDS, EVOLUTION_IDS, ORGANELLE_IDS, elementTier } from "@o27/data";
import type { EvolutionId } from "@o27/data";

const MICRO = 1_000_000;

export interface DayReport {
  readonly day: number;
  readonly tier: number;
  readonly zone: number;
  readonly power: number;
  readonly rank: number;
  readonly league: number;
  /** Somme des niveaux d'organites, et nombre d'organites au niveau maximum. */
  readonly organelleLevels: number;
  readonly organellesMaxed: number;
  readonly evolutionLevels: number;
  readonly mutations: number;
  readonly troops: number;
  readonly sugarPerSecond: number;
  /** Part de la production de sucre que l'armée mange, en pourcentage. */
  readonly upkeepPercent: number;
  readonly storage: number;
  /** Combats du jour. */
  readonly raidsWon: number;
  readonly raidsLost: number;
  readonly attacksRepelled: number;
  readonly attacksSuffered: number;
  readonly huntsWon: number;
  readonly starved: number;
  readonly chestsOpened: number;
  readonly boosts: number;
  readonly allianceLevel: number;
  readonly contestRank: number;
  /** Connexions du jour où le joueur n'avait ni chantier ni évolution à lancer, faute de quoi que ce soit à faire. */
  readonly sessionsWithNothingToBuild: number;
  /** Connexions du jour où il n'a rien pu lancer faute de ressources. */
  readonly sessionsTooPoor: number;
}

/** Les combats et les coffres comptés depuis le début de la saison. */
export type Counts = Readonly<
  Record<
    | "raidsWon"
    | "raidsLost"
    | "attacksRepelled"
    | "attacksSuffered"
    | "huntsWon"
    | "starved"
    | "chestsOpened",
    number
  >
>;

/** Ce que la journée a compté : les totaux du soir et du matin, les connexions, les organites finis. */
export interface DayTally {
  readonly counts: Counts;
  readonly before: Counts;
  readonly nothing: number;
  readonly poor: number;
  readonly maxed: number;
}

/** Le récit du jour, l'état pris le soir. */
export function dayReport(state: PlayerState, tally: DayTally): DayReport {
  const { counts, before, nothing, poor } = tally;
  const power = openTier(state) >= elementTier("ranking") ? ranking(state, "power") : null;
  const production = productionRate(state, "sugar");
  const view = allianceView(state);
  return {
    day: seasonDay(state, state.now),
    tier: state.tier,
    zone: state.zone,
    power: totalPower(state),
    rank: power?.mine.rank ?? 0,
    league: power === null ? -1 : leagueOf(power.mine.rank, power.rows.length),
    organelleLevels: ORGANELLE_IDS.reduce((sum, id) => sum + state.organelles[id], 0),
    organellesMaxed: tally.maxed,
    evolutionLevels: EVOLUTION_IDS.reduce((sum, id) => sum + state.evolutions[id], 0),
    mutations: state.mutations.length,
    troops:
      partySize(state.troops) +
      groupsOut(state).reduce((sum, sortie) => sum + partySize(sortie.party), 0),
    sugarPerSecond: Math.round(production / 100) / 10,
    upkeepPercent: production === 0 ? 0 : Math.round((100 * upkeepRate(state)) / production),
    storage: Math.round(capacity(state, "sugar") / MICRO),
    raidsWon: counts.raidsWon - before.raidsWon,
    raidsLost: counts.raidsLost - before.raidsLost,
    attacksRepelled: counts.attacksRepelled - before.attacksRepelled,
    attacksSuffered: counts.attacksSuffered - before.attacksSuffered,
    huntsWon: counts.huntsWon - before.huntsWon,
    starved: counts.starved - before.starved,
    chestsOpened: counts.chestsOpened - before.chestsOpened,
    boosts: boostsKept(state),
    allianceLevel:
      view === null
        ? 0
        : 1 + ALLIANCE_TECH_IDS.reduce((sum, id) => sum + techLevel(view.tech[id]), 0),
    contestRank: contestBoard(state)?.mine.rank ?? 0,
    sessionsWithNothingToBuild: nothing,
    sessionsTooPoor: poor,
  };
}

/**
 * Les évolutions au maximum, pour les jalons du robot : au plus haut niveau, ou, pour une
 * réduction, déjà au plancher (le moteur refuse alors le niveau suivant).
 */
export function toppedEvolutions(state: PlayerState): EvolutionId[] {
  return EVOLUTION_IDS.filter((id) => researchOffer(state, id).blocked === "maxLevel");
}
