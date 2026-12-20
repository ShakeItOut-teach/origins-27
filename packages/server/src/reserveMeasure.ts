/**
 * La mesure de la réserve de départ (règle C-17, ADR 0141) : la réserve garde sept heures de
 * production en plus jusqu'au jour 10 ; sert-elle, et que reste-t-il au-dessus du plafond quand
 * elle finit ? Des totaux par saison, sans le joueur : ni compte, ni place, ni nom (règle B-18).
 * La base les garde (`noter_reserve`) ; un gardien les lit dans les statistiques
 * (`statistiques_reserve`).
 *
 * Un retour, c'est une visite (`/etat`) d'une partie qui existait déjà : l'ouverture du jeu, ou
 * son rechargement. La visite qui fait naître la partie ne compte pas. Les mesures notées :
 * - `early:returns` : un retour des jours 1 à 10 ;
 * - `early:above` : un retour des jours 1 à 10 où un stock dépasse la réserve ordinaire (ce que
 *   la réserve de départ a gardé) ; quantité : combien de ressources dépassent ;
 * - `dayEleven:returns` : un retour du jour 11 ;
 * - `dayEleven:above` : un retour du jour 11 où un stock dépasse le plafond (la production de
 *   cette ressource est arrêtée tant qu'il ne dépense pas) ; quantité : combien de ressources.
 */
import { capacity, ordinaryCapacity, seasonDay } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { ResourceId } from "@o27/data";
import type { StateReply } from "./service";

/** Une mesure à ajouter : son nom, et la quantité qui s'ajoute à son total (0 : compter seulement). */
export interface ReserveMeasure {
  readonly measure: string;
  readonly amount: number;
}

/** Combien de ressources ont un stock au-dessus de ce plafond. */
function above(
  state: PlayerState,
  ceiling: (state: PlayerState, resource: ResourceId) => number,
): number {
  return RESOURCE_IDS.filter((id) => state.resources[id] > ceiling(state, id)).length;
}

/** Ce qu'une visite ajoute à la mesure de la réserve de départ ; rien hors des jours 1 à 11. */
export function reserveMeasures(reply: StateReply): ReserveMeasure[] {
  if (reply.status !== "done" || reply.created) return [];
  const state = reply.state;
  const day = seasonDay(state, state.now);
  const last = BALANCE.startReserve.lastDay;
  if (day > last + 1) return [];
  // Jusqu'au jour 10, le plafond garde la réserve de départ : on mesure à la réserve ordinaire.
  // Au jour 11, le plafond est redevenu la réserve ordinaire.
  const prefix = day <= last ? "early" : "dayEleven";
  const count = above(state, day <= last ? ordinaryCapacity : capacity);
  const measures = [{ measure: `${prefix}:returns`, amount: 0 }];
  if (count > 0) measures.push({ measure: `${prefix}:above`, amount: count });
  return measures;
}
