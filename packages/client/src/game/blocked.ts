/**
 * Pourquoi une fiche ne peut pas envoyer ses cellules maintenant : la phrase que le joueur lit
 * sous le bouton, `null` quand rien ne l'en empêche. Une fonction par sorte de fiche ; la
 * première raison qui tient est la seule dite. Pendant un trajet, c'est toujours celle-là, comme
 * pour le moteur (`waitsForMove`).
 */
import {
  humanTarget,
  isAlly,
  partyOf,
  partySize,
  versusBlock,
  waitsForMove,
  firstSortie,
  groupsOut,
  sortieTarget,
} from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import type { OrderType, TroopId } from "@o27/data";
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
  if (waitsForMove(state, "sendRaid")) return translate(lang, "state.moving");
  if (raid.ally) return translate(lang, "state.ally");
  if (raid.humanBlock !== null) return raid.humanBlock;
  if ((!raid.mine && firstSortie(state, "raid") !== null) || firstSortie(state, "hunt") !== null) {
    return translate(lang, "state.oneSortie");
  }
  if (raid.closedFor > 0) {
    return translate(lang, "state.rivalClosedFor").replace("{t}", formatAway(raid.closedFor, lang));
  }
  if (partySize(state.troops) === 0) return translate(lang, "state.noTroops");
  if (state.energy < raid.energy) return translate(lang, "state.noEnergy");
  return null;
}

/**
 * Un rival qu'on ne peut pas attaquer, pour une raison qui tient à lui : un allié, un organisme
 * encore sur ses gardes, ou une espèce humaine qu'un garde-fou protège (trop jeune, trop
 * faible, déjà attaquée aujourd'hui, sous bouclier, ou inconnue). Un tuto ne le montre pas.
 */
export function outOfReach(state: PlayerState, rival: Rival): boolean {
  if (isAlly(state, rival)) return true;
  if ((state.placeReadyAt[rival.id] ?? 0) > state.now) return true;
  if (!rival.human) return false;
  const target = humanTarget(state, rival);
  return target === null || versusBlock(state, target) !== null;
}

/** Une sortie vers un lieu : le lieu d'une goutte, ou un gisement de l'océan. */
export interface TripSituation {
  /** L'expédition en route est partie vers ce lieu-ci. */
  readonly mine: boolean;
  /** Énergie que demande la sortie. */
  readonly energy: number;
}

/**
 * Une autre expédition est en route : on dit quand elle rentre, pour que le joueur sache quand
 * revenir (un refus dit le chemin).
 */
function oneAtATime(trip: { readonly returnsAt: number }, now: number, lang: Lang): string {
  const left = trip.returnsAt - now;
  if (left <= 0) return translate(lang, "state.oneAtATime");
  return translate(lang, "state.oneAtATimeBack").replace("{t}", formatDuration(left, lang));
}

/** Envoyer une expédition vers un lieu de la goutte. */
export function placeBlocked(
  state: PlayerState,
  trip: TripSituation & { readonly restingFor: number },
  lang: Lang,
): string | null {
  if (waitsForMove(state, "sendExpedition")) return translate(lang, "state.moving");
  const out = firstSortie(state, "expedition");
  if (out !== null && !trip.mine) return oneAtATime(out, state.now, lang);
  if (trip.restingFor > 0) {
    return translate(lang, "state.restingFor").replace(
      "{t}",
      formatDuration(trip.restingFor, lang),
    );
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
  if (waitsForMove(state, "gather")) return translate(lang, "state.moving");
  if (trip.zone > state.zone) return translate(lang, "state.zoneClosed");
  const out = firstSortie(state, "expedition");
  if (out !== null && !trip.mine) return oneAtATime(out, state.now, lang);
  if (trip.left <= 0) return translate(lang, "state.depleted");
  if (state.energy < trip.energy) return translate(lang, "state.noEnergy");
  return null;
}

/** Ce que la fiche d'une chasse sait de sa cible : la fiche la passe telle quelle. */
export interface HuntSituation {
  readonly target: { readonly id: string };
  readonly offer: { readonly energy: number };
  /** Une raison propre à cette cible (trop haute, par exemple). */
  readonly closed?: string | null;
  /** L'ordre que la fiche enverrait : chasser une proie, un prédateur, le Léviathan… */
  readonly order: (party: Readonly<Record<TroopId, number>>) => { readonly type: OrderType };
}

/** Chasser une proie de la goutte, un prédateur ou le Léviathan. */
export function preyBlocked(state: PlayerState, hunt: HuntSituation, lang: Lang): string | null {
  if (waitsForMove(state, hunt.order(partyOf()).type)) return translate(lang, "state.moving");
  if (hunt.closed !== undefined && hunt.closed !== null) return hunt.closed;
  if (groupsOut(state).some((sortie) => sortieTarget(sortie) !== hunt.target.id)) {
    return translate(lang, "state.oneHunt");
  }
  const restingFor = (state.placeReadyAt[hunt.target.id] ?? 0) - state.now;
  if (restingFor > 0) {
    return translate(lang, "state.restingFor").replace("{t}", formatDuration(restingFor, lang));
  }
  if (partySize(state.troops) === 0) return translate(lang, "state.noTroops");
  if (state.energy < hunt.offer.energy) return translate(lang, "state.noEnergy");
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
  if (waitsForMove(state, "reinforceAlly")) return translate(lang, "state.moving");
  if (state.escort !== null) return translate(lang, "feed.busy");
  const late = escort.trip === null || state.now + escort.trip > escort.resolveAt;
  return late ? translate(lang, "feed.tooLate") : null;
}
