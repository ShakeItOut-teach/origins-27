/**
 * Pourquoi une fiche ne peut pas envoyer ses cellules maintenant : la phrase que le joueur lit
 * sous le bouton, `null` quand rien ne l'en empêche. Une fonction par sorte de fiche ; la
 * première raison qui tient est la seule dite. Pendant un trajet, c'est toujours celle-là, comme
 * pour le moteur (`waitsForMove`).
 */
import {
  energyIn,
  humanTarget,
  isAlly,
  partyOf,
  restingMs,
  versusBlock,
  waitsForMove,
} from "@o27/core";
import type { PlayerState, Rival } from "@o27/core";
import type { OrderType, TroopId } from "@o27/data";
import { cellsBlocked, sortieBlocked } from "./sortieText";
import { fillText, formatDuration, translate } from "./text";
import type { Lang } from "./text";

function energyBlocked(state: PlayerState, need: number, lang: Lang): string | null {
  if (state.energy >= need) return null;
  const t = formatDuration(energyIn(state, need), lang);
  return fillText(translate(lang, "state.noEnergyFor"), { t });
}

/** Ce que la fiche d'un rival sait de lui, en plus de la partie du joueur. */
export interface RaidSituation {
  readonly rival: string;
  /** Le rival est un allié : on ne l'attaque pas. */
  readonly ally: boolean;
  /** Le garde-fou qui arrête l'attaque contre une espèce humaine, déjà dit en clair. */
  readonly humanBlock: string | null;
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
  const out = sortieBlocked(state, raid.rival, lang);
  if (out !== null) return out;
  if (raid.closedFor > 0) {
    return translate(lang, "state.rivalClosedFor").replace(
      "{t}",
      formatDuration(raid.closedFor, lang),
    );
  }
  const cells = cellsBlocked(state, lang);
  if (cells !== null) return cells;
  return energyBlocked(state, raid.energy, lang);
}

/**
 * Un rival qu'on ne peut pas attaquer, pour une raison qui tient à lui : un allié, un organisme
 * encore sur ses gardes, ou une espèce humaine qu'un garde-fou protège (trop jeune, trop
 * faible, déjà attaquée aujourd'hui, sous bouclier, ou inconnue). Un tuto ne le montre pas.
 */
export function outOfReach(state: PlayerState, rival: Rival): boolean {
  if (isAlly(state, rival)) return true;
  if (restingMs(state, rival.id) > 0) return true;
  if (!rival.human) return false;
  const target = humanTarget(state, rival);
  return target === null || versusBlock(state, target) !== null;
}

/** Une sortie vers un lieu : le lieu d'une goutte, ou un gisement de l'océan. */
export interface TripSituation {
  /** Énergie que demande la sortie. */
  readonly energy: number;
}

/** Envoyer une expédition vers un lieu de la goutte. */
export function placeBlocked(
  state: PlayerState,
  trip: TripSituation & { readonly place: string; readonly restingFor: number },
  lang: Lang,
): string | null {
  if (waitsForMove(state, "sendExpedition")) return translate(lang, "state.moving");
  const out = sortieBlocked(state, trip.place, lang);
  if (out !== null) return out;
  if (trip.restingFor > 0) {
    return translate(lang, "state.restingFor").replace(
      "{t}",
      formatDuration(trip.restingFor, lang),
    );
  }
  return energyBlocked(state, trip.energy, lang);
}

/** Récolter un gisement de l'océan. */
export function depositBlocked(
  state: PlayerState,
  trip: TripSituation & { readonly deposit: string; readonly zone: number; readonly left: number },
  lang: Lang,
): string | null {
  if (waitsForMove(state, "gather")) return translate(lang, "state.moving");
  if (trip.zone > state.zone) return translate(lang, "state.zoneClosed");
  const out = sortieBlocked(state, trip.deposit, lang);
  if (out !== null) return out;
  if (trip.left <= 0) return translate(lang, "state.depleted");
  return energyBlocked(state, trip.energy, lang);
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
  const out = sortieBlocked(state, hunt.target.id, lang);
  if (out !== null) return out;
  const restingFor = restingMs(state, hunt.target.id);
  if (restingFor > 0) {
    return translate(lang, "state.restingFor").replace("{t}", formatDuration(restingFor, lang));
  }
  const cells = cellsBlocked(state, lang);
  if (cells !== null) return cells;
  return energyBlocked(state, hunt.offer.energy, lang);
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
  if (escort.trip === null) return translate(lang, "state.zoneClosed");
  const late = state.now + escort.trip > escort.resolveAt;
  return late ? translate(lang, "feed.tooLate") : cellsBlocked(state, lang);
}
