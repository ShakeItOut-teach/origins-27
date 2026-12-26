import {
  MICRO,
  advance,
  capacity,
  crisisRate,
  organelleOpen,
  plannedLevel,
  productionRate,
  upgradeBlock,
  upkeepRate,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, ORGANELLE_IDS, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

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

const DRIVES = [
  "construction",
  "buildQueue",
  "organelles",
  "troops",
  "training",
  "trainingQueue",
  "splicing",
  "sorties",
  "escort",
] as const satisfies readonly (keyof PlayerState)[];
const FORESEEN_MS = 5000;

let foreseen: { readonly from: PlayerState; readonly built: PlayerState } | null = null;

function onceBuilt(state: PlayerState, endsAt: number): PlayerState {
  if (foreseen !== null) {
    const { from, built } = foreseen;
    const age = state.now - from.now;
    if (age >= 0 && age < FORESEEN_MS && DRIVES.every((key) => state[key] === from[key]))
      return built;
  }
  const built = advance(state, endsAt).state;
  foreseen = { from: state, built };
  return built;
}

/**
 * Le temps pour avoir `cost` de cette ressource : avec ce que la cellule gagne aujourd'hui, ou,
 * si elle n'en gagne pas, avec ce qu'apportera le chantier en cours (le Réticulum qui se bâtit
 * donnera des lipides). `null` si rien ne la donnera : jamais un « prêt dans » faux.
 */
function waitFor(state: PlayerState, resource: ResourceId, cost: number): number | null {
  const rate = netRate(state, resource);
  if (rate > 0) return Math.ceil((cost - state.resources[resource]) / rate);
  const building = state.construction;
  if (building === null || building.endsAt <= state.now) return null;
  const { effect } = BALANCE.organelles[building.organelle];
  if (effect.kind !== "production" || effect.resource !== resource) return null;
  const after = onceBuilt(state, building.endsAt);
  const later = netRate(after, resource);
  // Seul un chantier qui la produit compte : des cellules filles mortes de faim entre-temps, ou
  // une production qui ne couvre toujours pas ce qu'elles mangent, ne promettent rien.
  if (later <= 0 || productionRate(after, resource) <= productionRate(state, resource)) return null;
  const left = Math.max(0, cost - after.resources[resource]);
  return building.endsAt - state.now + Math.ceil(left / later);
}

/** Ce qui manque pour payer un prix, ressource par ressource. Vide si le joueur peut payer. */
export function shortfalls(
  state: PlayerState,
  cost: Readonly<Record<ResourceId, number>>,
): Shortfall[] {
  return RESOURCE_IDS.filter((id) => cost[id] > state.resources[id]).map((id) => {
    const missing = cost[id] - state.resources[id];
    const fits = cost[id] <= capacity(state, id);
    return { resource: id, missing, waitMs: fits ? waitFor(state, id, cost[id]) : null };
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
        organelleOpen(state, id) &&
        state.organelles[id] === 0 &&
        state.construction?.organelle !== id &&
        !state.buildQueue.some((entry) => entry.organelle === id)
      );
    }) ?? null
  );
}

export type StorePath =
  | { readonly kind: "store"; readonly build: boolean }
  | { readonly kind: "storeTop"; readonly land: boolean };

export function storePath(
  state: PlayerState,
  cost: Readonly<Record<ResourceId, number>>,
): StorePath | null {
  if (RESOURCE_IDS.every((id) => cost[id] <= capacity(state, id))) return null;
  const block = upgradeBlock(state, "vacuole", plannedLevel(state, "vacuole"));
  return block === "needsLand" || block === "maxLevel"
    ? { kind: "storeTop", land: block === "needsLand" }
    : { kind: "store", build: state.organelles.vacuole === 0 };
}

export type LackPath =
  | { readonly kind: "hunt" | "eaten" | "idle" }
  | { readonly kind: "build"; readonly organelle: OrganelleId };

export function lackPath(state: PlayerState, { resource }: Pick<Shortfall, "resource">): LackPath {
  if (resource === "proteins") return { kind: "hunt" };
  if (resource === "sugar" && upkeepRate(state) > 0) return { kind: "eaten" };
  const organelle = producerToBuild(state, resource);
  return organelle === null ? { kind: "idle" } : { kind: "build", organelle };
}

export function lackReason(state: PlayerState, lack: Shortfall, lang: Lang): string | null {
  if (lack.waitMs !== null) return null;
  if (lack.missing + state.resources[lack.resource] > capacity(state, lack.resource)) return null;
  const path = lackPath(state, lack);
  if (path.kind !== "build") return translate(lang, `missing.${path.kind}`);
  const o = translate(lang, `organelle.${path.organelle}.name`);
  return fillText(translate(lang, "missing.build"), { o });
}

export const wholeLack = (missing: number): number => Math.ceil(missing / MICRO) * MICRO;

export function longestWait(lacks: readonly Shortfall[]): number | null {
  const known = lacks.flatMap((lack) => (lack.waitMs === null ? [] : [lack.waitMs]));
  return known.length > 0 && known.length === lacks.length ? Math.max(...known) : null;
}
