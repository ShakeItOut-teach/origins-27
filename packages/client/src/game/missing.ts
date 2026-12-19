import { capacity, crisisRate, productionRate, upkeepRate } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { isOrganelleOpen } from "./unlock";

export interface Shortfall {
  readonly resource: ResourceId;
  /** Ce qu'il manque, en millionièmes d'unité. */
  readonly missing: number;
  /**
   * Le temps que la production mettra à le donner, ou `null` si elle ne le donnera jamais :
   * rien ne produit cette ressource, les troupes mangent tout, ou la réserve est trop petite.
   * Un organite en chantier qui la produira compte : la fin du chantier, puis sa production.
   */
  readonly waitMs: number | null;
}

/** Ce que la cellule gagne vraiment par milliseconde : sa production, moins ce que mangent les troupes. */
export function netRate(state: PlayerState, resource: ResourceId): number {
  const made = crisisRate(state, productionRate(state, resource));
  return resource === "sugar" ? made - upkeepRate(state) : made;
}

/**
 * Le temps pour gagner `missing` de cette ressource : avec la production d'aujourd'hui, ou, s'il
 * n'y en a pas, avec celle qu'apportera le chantier en cours (le Réticulum qui se bâtit donnera
 * des lipides). `null` si rien ne la produira.
 */
function waitFor(state: PlayerState, resource: ResourceId, missing: number): number | null {
  const rate = netRate(state, resource);
  if (rate > 0) return Math.ceil(missing / rate);
  const building = state.construction;
  if (building === null || building.endsAt <= state.now) return null;
  const after: PlayerState = {
    ...state,
    organelles: { ...state.organelles, [building.organelle]: building.toLevel },
  };
  const later = netRate(after, resource);
  if (later <= 0) return null;
  return building.endsAt - state.now + Math.ceil(missing / later);
}

/** Ce qui manque pour payer un prix, ressource par ressource. Vide si le joueur peut payer. */
export function shortfalls(
  state: PlayerState,
  cost: Readonly<Record<ResourceId, number>>,
): Shortfall[] {
  return RESOURCE_IDS.filter((id) => cost[id] > state.resources[id]).map((id) => {
    const missing = cost[id] - state.resources[id];
    const fits = cost[id] <= capacity(state, id);
    return { resource: id, missing, waitMs: fits ? waitFor(state, id, missing) : null };
  });
}

/**
 * L'organite ouvert, pas encore bâti ni en chantier, qui produirait cette ressource : le chemin
 * à dire quand rien n'en produit (les lipides avant le Réticulum). `null` s'il n'y en a pas.
 */
export function producerToBuild(state: PlayerState, resource: ResourceId): OrganelleId | null {
  return (
    ORGANELLE_IDS.find((id) => {
      const effect = BALANCE.organelles[id].effect;
      return (
        effect.kind === "production" &&
        effect.resource === resource &&
        isOrganelleOpen(id, state.tier) &&
        state.organelles[id] === 0 &&
        state.construction?.organelle !== id &&
        !state.buildQueue.some((entry) => entry.organelle === id)
      );
    }) ?? null
  );
}
