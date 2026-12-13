/**
 * Ce que dit la fiche d'une ressource, quand on touche son compteur (retour du propriétaire du
 * 13/12/2026 : « Cliquer sur la ressource indique ce qui permet de l'augmenter et où la trouver.
 * Ça indique le stock total aussi »). Combien on en a, ce que la réserve peut garder, les
 * organites qui en donnent plus, ceux qui agrandissent la réserve, et où en trouver. Rien de ce
 * qui n'est pas encore débloqué n'y paraît. Aucune règle de jeu ici : on lit le moteur et les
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

/** Les ressources des gisements de l'océan : toutes les sortes de lieux (core/ocean.ts). */
const GATHERED: readonly ResourceId[] = [...new Set(Object.values(PLACE_RESOURCE))];

/** Les ressources des lieux de la goutte : amas de sucre et débris (core/world.ts). */
const DROP: readonly ResourceId[] = [PLACE_RESOURCE.sugarCluster, PLACE_RESOURCE.debris];

/**
 * Ce qu'un organite fait pour une ressource : en produire, ou mieux la récolter. Le bonus de
 * récolte s'applique aux gisements, de toutes sortes (core/gather.ts) ; celui de chasse, aux
 * protéines des proies (core/advance.ts).
 */
function helps(id: OrganelleId, resource: ResourceId): boolean {
  const effect = BALANCE.organelles[id].effect;
  if (effect.kind === "production") return effect.resource === resource;
  if (effect.kind !== "bonus") return false;
  if (effect.stat === "gather") return GATHERED.includes(resource);
  return effect.stat === "huntProteins" && resource === "proteins";
}

/**
 * Les chemins vers une ressource, chacun avec ce qui l'ouvre et, pour la goutte, ce qui la
 * ferme : une fois l'océan ouvert, la carte ne montre plus la goutte.
 */
const WAYS: readonly {
  readonly key: TextKey;
  readonly opens: UiElementId;
  readonly closes?: UiElementId;
  readonly gives: readonly ResourceId[];
}[] = [
  { key: "resource.way.tap", opens: "cell", gives: ["sugar"] },
  { key: "resource.way.deposit", opens: "map", closes: "worldMap", gives: DROP },
  { key: "resource.way.ocean", opens: "worldMap", gives: GATHERED },
  { key: "resource.way.hunt", opens: "hunt", gives: ["proteins"] },
  // Le butin d'un pillage emporte les trois (core/loot.ts).
  { key: "resource.way.raid", opens: "raid", gives: RESOURCE_IDS },
  { key: "resource.way.chest", opens: "dailyQuests", gives: RESOURCE_IDS },
];

/** Un chemin se montre une fois ouvert, et tant qu'il n'est pas fermé. */
function isOpenWay(way: (typeof WAYS)[number], tier: number): boolean {
  if (!isVisible(way.opens, tier)) return false;
  return way.closes === undefined || !isVisible(way.closes, tier);
}

export function resourceFacts(state: PlayerState, id: ResourceId): ResourceFacts {
  const open = ORGANELLE_IDS.filter((organelle) => isOrganelleOpen(organelle, state.tier));
  return {
    amount: state.resources[id],
    cap: capacity(state, id),
    rate: netRate(state, id),
    makers: open.filter((organelle) => helps(organelle, id)),
    keepers: open.filter((organelle) => BALANCE.organelles[organelle].effect.kind === "storage"),
    ways: WAYS.filter((way) => way.gives.includes(id) && isOpenWay(way, state.tier)).map(
      (way) => way.key,
    ),
  };
}
