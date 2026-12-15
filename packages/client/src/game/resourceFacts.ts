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
import { isOrderOpen, isOrganelleOpen, isVisible } from "./unlock";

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
  /** Ce que dit la fiche quand la réserve est pleine, selon ce qui est déjà ouvert. */
  readonly fullNote: TextKey;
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
 * Les chemins vers une ressource, chacun avec ce qui l'ouvre. La goutte reste citée une fois
 * l'océan ouvert : la carte la montre encore, et ses cellules y récoltent toujours.
 */
const WAYS: readonly {
  readonly key: TextKey;
  readonly opens: UiElementId;
  readonly gives: readonly ResourceId[];
}[] = [
  { key: "resource.way.tap", opens: "cell", gives: ["sugar"] },
  { key: "resource.way.deposit", opens: "map", gives: DROP },
  { key: "resource.way.ocean", opens: "worldMap", gives: GATHERED },
  { key: "resource.way.hunt", opens: "hunt", gives: ["proteins"] },
  // Le butin d'un pillage emporte les trois (core/loot.ts).
  { key: "resource.way.raid", opens: "raid", gives: RESOURCE_IDS },
  { key: "resource.way.chest", opens: "dailyQuests", gives: RESOURCE_IDS },
];

/**
 * Les ressources qu'un achat de l'alliance apporte : celles que nomme un article de la boutique
 * (aujourd'hui la seule ration, en protéines ; core/alliance.ts).
 */
const BOUGHT: readonly ResourceId[] = RESOURCE_IDS.filter((id) =>
  Object.values(BALANCE.alliance.shop).some((item) => id in item),
);

/**
 * Ce que dit une réserve pleine : ce qu'on ramasse en plus est perdu, mais ce qu'on vous donne
 * entre en entier (core : tutorials.ts, chests.ts, quests.ts, alliance.ts). Seul ce qui est déjà
 * ouvert est nommé : la production à partir du palier où elle s'affiche, la récompense d'un tuto,
 * puis le coffre, puis le cadeau de l'alliance, et l'achat pour ce qu'un achat apporte.
 */
function fullNote(tier: number, id: ResourceId): TextKey {
  if (!isVisible("productionRate", tier)) return "resource.sheet.full.start";
  if (isOrderOpen("claimGift", tier)) {
    return isOrderOpen("buyAlliance", tier) && BOUGHT.includes(id)
      ? "resource.sheet.full.alliance"
      : "resource.sheet.full.gift";
  }
  return isOrderOpen("openReward", tier)
    ? "resource.sheet.full.chest"
    : "resource.sheet.full.reward";
}

export function resourceFacts(state: PlayerState, id: ResourceId): ResourceFacts {
  const open = ORGANELLE_IDS.filter((organelle) => isOrganelleOpen(organelle, state.tier));
  return {
    amount: state.resources[id],
    cap: capacity(state, id),
    rate: netRate(state, id),
    makers: open.filter((organelle) => helps(organelle, id)),
    keepers: open.filter((organelle) => BALANCE.organelles[organelle].effect.kind === "storage"),
    fullNote: fullNote(state.tier, id),
    ways: WAYS.filter((way) => way.gives.includes(id) && isVisible(way.opens, state.tier)).map(
      (way) => way.key,
    ),
  };
}
