/**
 * Ce que montre le bas de la fiche d'un organite : le prix et le bouton, et s'il est éteint parce
 * qu'un chantier tourne déjà sans place dans la file. Jamais une fiche muette : avant la file,
 * pendant un chantier, la fiche d'un autre organite dit encore ce qu'il coûtera, et quand le
 * suivant pourra partir. Aucune règle ici : on demande au moteur et à la table de déblocage ;
 * l'écran ne fait qu'afficher ce que cette fonction lui rend.
 */
import { maxLevelOf, plannedLevel, queueHasRoom } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import { isTierOpen } from "./unlock";

export interface SheetOfferView {
  /** Le prix et le bouton sont montrés. */
  readonly offers: boolean;
  /** Un chantier tourne et la file ne peut pas prendre celui-ci : le bouton est éteint. */
  readonly held: boolean;
  /** Le niveau visé est déjà le plus haut. */
  readonly maxed: boolean;
  /** La file des chantiers est ouverte à ce palier. */
  readonly queueOpen: boolean;
  /**
   * Avant la file, pendant un chantier : le temps avant que le suivant puisse partir, à dire
   * sous le prix. `null` : rien à dire (pas de chantier, file ouverte, ou il finit maintenant).
   */
  readonly nextIn: number | null;
}

export function sheetOffer(
  state: PlayerState,
  id: OrganelleId,
  canUpgrade: boolean,
): SheetOfferView {
  const planned = plannedLevel(state, id);
  const maxed = planned >= maxLevelOf(state, id);
  const queueOpen = isTierOpen(BALANCE.buildQueue.tier, state.tier);
  const building = state.construction;
  const held = building !== null && !queueHasRoom(state);
  // Son propre chantier en cours dit déjà le temps qui reste : pas de second prix éteint dessous.
  const ownBuild = building?.organelle === id;
  const offers = (planned === 0 || (canUpgrade && !maxed)) && !(held && ownBuild);
  const left = building === null ? 0 : building.endsAt - state.now;
  const nextIn = held && !queueOpen && left > 0 ? left : null;
  return { offers, held, maxed, queueOpen, nextIn };
}
