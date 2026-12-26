/**
 * Ce que le jeu fait entendre (ADR 0071) : quel son pour quel événement, et quelle musique pour
 * quel moment. Rien que des choix, sans aucun son joué ici : le moteur (`src/sound/`) les joue.
 */
import {
  MICRO,
  attackWarning,
  birthSchedule,
  lockedSize,
  leviathanThreat,
  nightEnd,
  seasonDay,
} from "@o27/core";
import type { GameEvent, PlayerState } from "@o27/core";
import { BALANCE, SEASON_DAYS } from "@o27/data";
import type { Reveal } from "./heroReveal";
import { isUnlocked } from "./revealKind";
import type { SoundSettings } from "./soundSettings";
import type { Tab } from "./tabs";
import { isVisible } from "./unlock";

/** Les sons d'action et les alertes. */
export const CUES = [
  "incoming",
  "season",
  "lose",
  "win",
  "tuto",
  "reward",
  "alliance",
  "buildDone",
  "ready",
  "report",
  "attack",
  "build",
  "recruit",
  "harvest",
  // Un bouton éteint touché (charte G-22) : court et sourd, jamais le clic d'une réussite.
  "refuse",
  "click",
] as const;
export type Cue = (typeof CUES)[number];

/** Au plus ce nombre de sons pour une salve d'événements : dix chantiers finis, un seul son. */
export const MAX_CUES_AT_ONCE = 2;

const BY_EVENT: Partial<Record<GameEvent["type"], Cue>> = {
  harvested: "harvest",
  expeditionReturned: "harvest",
  constructionStarted: "build",
  constructionQueued: "build",
  constructionDone: "buildDone",
  evolutionDone: "buildDone",
  troopRankDone: "buildDone",
  drillLearned: "buildDone",
  genesChosen: "buildDone",
  troopBorn: "ready",
  troopSpliced: "ready",
  huntSent: "attack",
  raidSent: "attack",
  escortSent: "attack",
  huntReturned: "report",
  raidReturned: "report",
  escortReturned: "report",
  rivalSpied: "report",
  rivalSpyFailed: "report",
  raidBounced: "report",
  // Le rival annoncé a fait demi-tour : un rapport arrive (ADR 0105).
  attackTurnedBack: "report",
  attackRepelled: "win",
  leviathanRepelled: "win",
  apexReached: "win",
  attackSuffered: "lose",
  leviathanStruck: "lose",
  troopsStarved: "lose",
  tutorialRewarded: "tuto",
  chestOpened: "reward",
  chestEarned: "reward",
  leagueReward: "reward",
  heroStarred: "reward",
  tierReached: "reward",
  allianceGift: "reward",
  allianceJoined: "alliance",
  alliesHelped: "alliance",
  buildHelped: "alliance",
};

/** Un même son ne se répète pas avant ce délai, en secondes : pas de rafale. */
export const SAME_CUE_GAP_S = 0.15;

/**
 * Un effet peut jouer : le son activé, les effets audibles, le moteur en marche, et pas le même
 * son à l'instant (`sinceSameS` : secondes depuis qu'il a sonné).
 */
export function mayPlay(settings: SoundSettings, running: boolean, sinceSameS: number): boolean {
  return settings.on && settings.effects > 0 && running && sinceSameS >= SAME_CUE_GAP_S;
}

/** Le son d'un événement du jeu ; `null` pour ceux qui passent en silence. */
export function eventCue(event: GameEvent): Cue | null {
  if (event.type === "huntResolved" || event.type === "raidResolved")
    return event.won ? "win" : "lose";
  if (event.type === "rewardOpened") return event.auto ? null : "reward";
  if (event.type === "harvested") return event.amount >= MICRO ? "harvest" : null;
  return BY_EVENT[event.type] ?? null;
}

export function revealCue(reveal: Reveal): Cue {
  if (reveal.kind === "cells") return "harvest";
  return isUnlocked(reveal) ? "win" : "reward";
}

/** Les sons d'une salve : chacun une fois, les plus importants d'abord, pas plus de deux. */
export function cuesOf(found: readonly (Cue | null)[]): Cue[] {
  const unique = new Set(found.filter((cue): cue is Cue => cue !== null));
  return CUES.filter((cue) => unique.has(cue)).slice(0, MAX_CUES_AT_ONCE);
}

/** Ce que le son surveille dans l'état, d'un instant à l'autre. */
export interface Watch {
  /** Les cellules filles qui vont naître : le lot en cours et la file (ADR 0096). */
  readonly births: number;
  /** Une attaque ou le Léviathan approche. */
  readonly danger: boolean;
  /** Le jour de la saison, de 1 à 27. */
  readonly day: number;
  /** Le bouclier de nuit protège la cellule. */
  readonly asleep: boolean;
}

/** Le jour de la saison borné à la saison : 1 avant, 27 après. */
function dayOf(state: PlayerState): number {
  return Math.min(SEASON_DAYS, Math.max(1, seasonDay(state, state.now)));
}

/** Une menace que l'écran montre déjà (l'écran rougit) : une attaque proche, le Léviathan. */
function inDanger(state: PlayerState): boolean {
  if (isVisible("rivals", state.tier) && attackWarning(state) !== null) return true;
  if (!isVisible("zoneEvents", state.tier)) return false;
  const threat = leviathanThreat(state);
  const soon = BALANCE.rivals.incoming.warningMinutes * 60_000;
  return threat !== null && threat.strikesAt - state.now <= soon;
}

const birthsWaiting = (state: PlayerState): number =>
  birthSchedule(state).reduce((sum, batch) => sum + batch.count, 0);

export function watchOf(state: PlayerState): Watch {
  return {
    births: birthsWaiting(state) + lockedSize(state),
    danger: inDanger(state),
    day: dayOf(state),
    asleep: nightEnd(state, state.now) > state.now,
  };
}

/** Le dernier jour où l'on prévient que la saison va finir. */
const SEASON_WARNING_DAY = SEASON_DAYS - 1;

/** Les sons qui viennent d'un changement de l'état plutôt que d'un événement. */
export function watchCues(before: Watch, after: Watch): Cue[] {
  const cues: Cue[] = [];
  if (after.danger && !before.danger) cues.push("incoming");
  if (after.day >= SEASON_WARNING_DAY && before.day < SEASON_WARNING_DAY) cues.push("season");
  // Chaque lot commandé s'entend, même derrière une naissance en cours.
  if (after.births > before.births) cues.push("recruit");
  return cues;
}

/** Le moment de la partie, pour la musique. */
export type Moment = "calm" | "map" | "danger" | "rest";

/** La musique du moment : le jour de la saison, et ce qui se passe. La menace passe avant tout. */
export function musicMoment(watch: Watch, tab: Tab): Moment {
  if (watch.danger) return "danger";
  if (watch.asleep) return "rest";
  return tab === "map" ? "map" : "calm";
}
