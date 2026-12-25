/**
 * Ce que le Noyau demande pour monter d'un rang (lot 3, ADR 0104) : « environ six organites au bon
 * niveau, et cela fait une rotation ». La table vient de `data` ; le refus nomme ce qui manque.
 */
import { BALANCE } from "@o27/data";
import type { Order, OrganelleId } from "@o27/data";
import { orderNeeds } from "./buildings";
import { awaitsRank, organelleOpen } from "./open-organelles";
import { spliceSteps } from "./splice-steps";
import { maxLevelOf, plannedLevel } from "./stats";
import { rankNeeds } from "./troop-ranks";
import type { OrganelleNeed, PlayerState } from "./types";

/** Les organites que demande le rang `rank` du Noyau : sa ligne, puis le cycle qui tourne. */
export function rotationRow(rank: number): readonly OrganelleId[] {
  const { ranks, cycle } = BALANCE.nucleusRotation;
  const index = rank - 2;
  if (index < 0) return [];
  if (index < ranks.length) return ranks[index] ?? [];
  return cycle[(index - ranks.length) % cycle.length] ?? [];
}

/**
 * Ce qui manque pour monter le Noyau au rang suivant (celui d'après le Noyau prévu, chantiers
 * compris) : les organites de sa ligne, bâtis au rang d'avant — un chantier en cours ne compte
 * pas. Un organite que le palier du joueur n'a pas encore ouvert est ignoré : la rotation n'est
 * jamais une date déguisée. Vide si rien ne manque, ou si le Noyau est déjà à son plus haut rang.
 */
export function nucleusNeeds(state: PlayerState): OrganelleNeed[] {
  const target = plannedLevel(state, "nucleus") + 1;
  if (target > maxLevelOf(state, "nucleus")) return [];
  const level = target - 1;
  return rotationRow(target)
    .filter((id) => organelleOpen(state, id) && state.organelles[id] < level)
    .map((organelle) => ({ organelle, level }));
}

/**
 * Ce qui manque pour jouer cet ordre : le bâtiment qui l'abrite (ADR 0104) ; pour monter le Noyau,
 * sa rotation ; pour faire naître une cellule fille d'un rang pas encore acquis, les organites que
 * ses recherches demandent (lot 3). Vide si rien ne manque.
 */
export function orderMissing(state: PlayerState, order: Order): OrganelleNeed[] {
  const home = orderNeeds(state, order.type);
  if (home.length > 0) return home.filter(({ organelle }) => !awaitsRank(state, organelle));
  // Sous son palier, la cellule fille n'existe pas encore : refusée (« locked »), pas un chemin.
  if (order.type === "trainTroop") {
    const troop = BALANCE.troops[order.troop];
    return troop.tier <= state.tier ? rankNeeds(state, troop.rank) : [];
  }
  if (order.type === "transformTroop") {
    const reached = spliceSteps(order.troop, order.into).length > 0;
    return reached ? rankNeeds(state, BALANCE.troops[order.into].rank) : [];
  }
  return order.type === "upgrade" && order.organelle === "nucleus" ? nucleusNeeds(state) : [];
}
