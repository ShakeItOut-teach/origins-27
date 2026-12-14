/**
 * Ce que dit la fiche d'une ressource, quand on touche son compteur (retour du propriétaire du
 * 13/12/2026, tel qu'il l'a écrit : « Clicker sur la ressource indique ce qui permet de
 * l'augmenter et ou la trouver. Ça indiqué le stock total aussi »). Combien on en a, ce que la
 * réserve peut garder, les organites qui en donnent plus, ceux qui agrandissent la réserve, et où
 * en trouver. Rien de ce qui n'est pas encore débloqué n'y paraît. Aucune règle de jeu ici : on lit le moteur et les
 * données.
 */
import { capacity, netRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, PLACE_RESOURCE, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId, TextKey, UiElementId } from "@o27/data";
import { isOrganelleOpen, isVisible } from "./unlock";

export interface ResourceFacts {
  /** Ce qu'on a, en millionièmes. */
  readonly amount: number;
  /** Ce que la réserve peut garder, en millionièmes. */
  readonly cap: number;
  /** Le gain net, par milliseconde (négatif quand les cellules filles mangent plus). */
  readonly rate: number;
  /** Les organites qui en donnent plus, à leur prochain niveau. */
  readonly makers: readonly OrganelleId[];
  /** Les organites qui agrandissent la réserve. */
  readonly keepers: readonly OrganelleId[];
  /** Où en trouver : une phrase par chemin ouvert. */
  readonly ways: readonly TextKey[];
}

/** Ce que donnent les gisements de la goutte : chaque sorte de gisement a sa ressource. */
const FROM_DEPOSITS: readonly ResourceId[] = RESOURCE_IDS.filter((resource) =>
  Object.values(PLACE_RESOURCE).includes(resource),
);

/**
 * Ce qu'un organite fait pour une ressource : en produire, mieux récolter les gisements (le bonus
 * vaut pour tout gisement), ou mieux chasser (la chasse ne rapporte que des protéines).
 */
function helps(id: OrganelleId, resource: ResourceId): boolean {
  const effect = BALANCE.organelles[id].effect;
  if (effect.kind === "production") return effect.resource === resource;
  if (effect.kind !== "bonus") return false;
  if (effect.stat === "gather") return FROM_DEPOSITS.includes(resource);
  return effect.stat === "huntProteins" && resource === "proteins";
}

/** Les chemins vers une ressource, chacun avec ce qui l'ouvre. */
const WAYS: readonly {
  readonly key: TextKey;
  readonly opens: UiElementId;
  readonly gives: readonly ResourceId[];
}[] = [
  { key: "resource.way.tap", opens: "cell", gives: ["sugar"] },
  { key: "resource.way.deposit", opens: "map", gives: FROM_DEPOSITS },
  { key: "resource.way.hunt", opens: "hunt", gives: ["proteins"] },
  // Le butin d'un pillage charge les trois ressources (les protéines en dernier, s'il reste de la
  // place : `loadLoot` dans le moteur).
  { key: "resource.way.raid", opens: "raid", gives: RESOURCE_IDS },
  { key: "resource.way.chest", opens: "dailyQuests", gives: ["sugar", "bricks", "proteins"] },
];

export function resourceFacts(state: PlayerState, id: ResourceId): ResourceFacts {
  const open = ORGANELLE_IDS.filter((organelle) => isOrganelleOpen(organelle, state.tier));
  return {
    amount: state.resources[id],
    cap: capacity(state, id),
    rate: netRate(state, id),
    makers: open.filter((organelle) => helps(organelle, id)),
    keepers: open.filter((organelle) => BALANCE.organelles[organelle].effect.kind === "storage"),
    ways: WAYS.filter((way) => way.gives.includes(id) && isVisible(way.opens, state.tier)).map(
      (way) => way.key,
    ),
  };
}
