/**
 * Pourquoi une fiche ne peut pas envoyer ses cellules maintenant : la phrase que le joueur lit
 * sous le bouton, `null` quand rien ne l'en empêche. Une fonction par sorte de fiche ; la
 * première raison qui tient est la seule dite.
 */
import { partySize } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { formatAway, formatDuration, translate } from "./text";
import type { Lang } from "./text";

/** Ce que la fiche d'un rival sait de lui, en plus de la partie du joueur. */
export interface RaidSituation {
  /** Le rival est un allié : on ne l'attaque pas. */
  readonly ally: boolean;
  /** Le garde-fou qui arrête l'attaque contre une espèce humaine, déjà dit en clair. */
  readonly humanBlock: string | null;
  /** Le groupe en route est parti vers ce rival-ci. */
  readonly mine: boolean;
  /** Temps pendant lequel le rival reste sur ses gardes. */
  readonly closedFor: number;
  /** Énergie que demande l'attaque. */
  readonly energy: number;
}

/** Attaquer un rival. */
export function raidBlocked(state: PlayerState, raid: RaidSituation, lang: Lang): string | null {
  if (raid.ally) return translate(lang, "state.ally");
  if (raid.humanBlock !== null) return raid.humanBlock;
  if ((state.raid !== null && !raid.mine) || state.hunt !== null) {
    return translate(lang, "state.oneSortie");
  }
  if (raid.closedFor > 0) {
    return translate(lang, "state.rivalClosedFor").replace("{t}", formatAway(raid.closedFor, lang));
  }
  if (partySize(state.troops) === 0) return translate(lang, "state.noTroops");
  if (state.energy < raid.energy) return translate(lang, "state.noEnergy");
  return null;
}

/** Une sortie vers un lieu : le lieu d'une goutte, ou un gisement de l'océan. */
export interface TripSituation {
  /** L'expédition en route est partie vers ce lieu-ci. */
  readonly mine: boolean;
  /** Énergie que demande la sortie. */
  readonly energy: number;
}

/** Envoyer une expédition vers un lieu de la goutte. */
export function placeBlocked(
  state: PlayerState,
  trip: TripSituation & { readonly restingFor: number },
  lang: Lang,
): string | null {
  if (state.expedition !== null && !trip.mine) return translate(lang, "state.oneAtATime");
  if (trip.restingFor > 0) {
    return translate(lang, "state.restingFor").replace("{t}", formatDuration(trip.restingFor));
  }
  if (state.energy < trip.energy) return translate(lang, "state.noEnergy");
  return null;
}

/** Récolter un gisement de l'océan. */
export function depositBlocked(
  state: PlayerState,
  trip: TripSituation & { readonly zone: number; readonly left: number },
  lang: Lang,
): string | null {
  if (trip.zone > state.zone) return translate(lang, "state.zoneClosed");
  if (state.expedition !== null && !trip.mine) return translate(lang, "state.oneAtATime");
  if (trip.left <= 0) return translate(lang, "state.depleted");
  if (state.energy < trip.energy) return translate(lang, "state.noEnergy");
  return null;
}

/** Chasser une proie de la goutte, un prédateur ou le Léviathan. */
export function preyBlocked(
  state: PlayerState,
  hunt: TripSituation & {
    /** Une raison propre à cette cible (trop haute, par exemple). */
    readonly closed: string | null;
    readonly restingFor: number;
  },
  lang: Lang,
): string | null {
  if (hunt.closed !== null) return hunt.closed;
  if ((state.hunt !== null && !hunt.mine) || state.raid !== null) {
    return translate(lang, "state.oneHunt");
  }
  if (hunt.restingFor > 0) {
    return translate(lang, "state.restingFor").replace("{t}", formatDuration(hunt.restingFor));
  }
  if (partySize(state.troops) === 0) return translate(lang, "state.noTroops");
  if (state.energy < hunt.energy) return translate(lang, "state.noEnergy");
  return null;
}

/**
 * Envoyer des renforts défendre un allié. `trip` : la durée du trajet jusqu'à lui (`null` s'il
 * est hors d'atteinte) ; `resolveAt` : l'heure du combat, qu'ils doivent devancer.
 */
export function escortBlocked(
  state: PlayerState,
  escort: { readonly trip: number | null; readonly resolveAt: number },
  lang: Lang,
): string | null {
  if (state.escort !== null) return translate(lang, "feed.busy");
  const late = escort.trip === null || state.now + escort.trip > escort.resolveAt;
  return late ? translate(lang, "feed.tooLate") : null;
}
