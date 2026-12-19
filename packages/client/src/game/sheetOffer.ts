/**
 * Ce que montre le bas de la fiche d'un organite : le prix et le bouton, et s'il est éteint parce
 * qu'un chantier tourne déjà sans place dans la file. Jamais une fiche muette : avant la file,
 * pendant un chantier, la fiche d'un autre organite dit encore ce qu'il coûtera, et quand le
 * suivant pourra partir. Aucune règle ici : on demande au moteur.
 */
import { maxLevelOf, plannedLevel, queueHasRoom } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId } from "@o27/data";

export interface SheetOfferView {
  /** Le prix et le bouton sont montrés. */
  readonly offers: boolean;
  /** Un chantier tourne et la file ne peut pas prendre celui-ci : le bouton est éteint. */
  readonly held: boolean;
  /** Le niveau visé est déjà le plus haut. */
  readonly maxed: boolean;
}

export function sheetOffer(
  state: PlayerState,
  id: OrganelleId,
  canUpgrade: boolean,
): SheetOfferView {
  const planned = plannedLevel(state, id);
  const maxed = planned >= maxLevelOf(state, id);
  const held = state.construction !== null && !queueHasRoom(state);
  // Son propre chantier en cours dit déjà le temps qui reste : pas de second prix éteint dessous.
  const ownBuild = state.construction?.organelle === id;
  const offers = (planned === 0 || (canUpgrade && !maxed)) && !(held && ownBuild);
  return { offers, held, maxed };
}
