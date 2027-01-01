/**
 * Les habitudes du joueur au rythme humain (`human.ts`) : ce qu'il bâtit d'abord, ce qu'il
 * peut payer (organites, cellules filles), et les étapes de la saison dont il note le jour.
 */
import {
  ZONE_COUNT,
  allBoostsOpen,
  boostedWork,
  boostsReady,
  capacity,
  orderTier,
  organelleOpen,
  plannedLevel,
  rankResearchOffer,
} from "@o27/core";
import type { OrderResult, OrganelleNeed, PlayerState } from "@o27/core";
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { BoostTarget, OrganelleId, TroopId } from "@o27/data";

const MICRO = 1_000_000;

/** Ordre de préférence pour bâtir et améliorer : produire d'abord, puis l'armée, puis le reste. */
export const BUILD_ORDER: readonly OrganelleId[] = [
  "mitochondrion",
  "ribosome",
  "vacuole",
  "nursery",
  "nucleus",
  "wall",
  // L'Emballeur et l'Estomac ne se bâtissent plus (ADR 0135).
  "cilia",
  "receptor",
  // Les quatre bâtiments de l’ADR 0104 : ce qu’ils abritent attend qu’ils soient bâtis.
  "plasmid",
  "reticulum",
  "symbiosome",
  "spliceosome",
];

/**
 * La course à la sortie des eaux : la Vacuole passe devant le reste. Elle commence à l'approche
 * du palier de l'APEX, une fois près de la surface (zone crépusculaire) : avant, on bâtit d'abord
 * de quoi produire au lieu d'économiser pour une réserve à la taille de la sortie.
 */
export function racing(state: PlayerState): boolean {
  return state.tier >= BALANCE.apex.tier - 2 && state.zone >= ZONE_COUNT - 2 && state.apex === null;
}

/** Ce que le refus du Noyau a nommé (rotation du lot 3) ; rien s'il a été accepté. */
export function nucleusLack(result: OrderResult): readonly OrganelleNeed[] {
  return !result.ok && result.error === "needsOrganelle" ? (result.missing ?? []) : [];
}

/**
 * Ce qu'il bâtit, dans l'ordre : comme un joueur avisé, le moins avancé d'abord, l'ordre de
 * préférence départage. Passent devant, et il économise pour eux (`first`) : ce que le
 * dernier refus du Noyau a nommé (`lacking`, le moins avancé d'abord), puis, pendant la
 * course, ce qui compte pour sortir des eaux.
 */
export function buildPriority(
  state: PlayerState,
  lacking: readonly OrganelleNeed[],
): {
  readonly first: readonly OrganelleId[];
  readonly open: readonly OrganelleId[];
} {
  const even = BUILD_ORDER.filter((id) => organelleOpen(state, id)).sort(
    (one, other) => plannedLevel(state, one) - plannedLevel(state, other),
  );
  // Pour sortir des eaux, il faut tous les organites au rang 20 (ADR 0104) : monter le moins
  // avancé d'abord est déjà la course. Seule la Vacuole passe devant, assez grande pour le prix.
  const race = racing(state);
  const first: OrganelleId[] = lacking
    .filter((need) => plannedLevel(state, need.organelle) < need.level)
    .map((need) => need.organelle)
    .sort((one, other) => plannedLevel(state, one) - plannedLevel(state, other));
  if (race && capacity(state, "sugar") < BALANCE.apex.cost.sugar * MICRO) first.push("vacuole");
  return { first, open: [...first, ...even.filter((id) => !first.includes(id))] };
}

/**
 * La recherche du rang suivant des cellules filles peut-elle partir (lot 3) ? L'ordre ouvert, le
 * Réticulum bâti, aucune recherche de rang en cours, ses organites au niveau, de quoi la payer.
 */
export function rankResearchReady(state: PlayerState): boolean {
  if (state.tier < orderTier("researchRank") || state.organelles.reticulum === 0) return false;
  const offer = rankResearchOffer(state);
  return state.rankResearch === null && offer.blocked === null && affordable(state, offer.cost);
}

const LONG_RESEARCH_MS = 20 * 60_000;
const WORTH_BOOSTING_MS = 8 * 60_000;

export function boostTarget(state: PlayerState, now: number): BoostTarget | null {
  if (boostsReady(state) === 0) return null;
  const research = (state.research?.endsAt ?? now) - now;
  const construction = (state.construction?.endsAt ?? now) - now;
  if (!allBoostsOpen(state.tier)) {
    if (construction > 0) return "construction";
    return boostedWork(state, "training") === null ? null : "training";
  }
  if (research > LONG_RESEARCH_MS) return "research";
  if (construction > WORTH_BOOSTING_MS) return "construction";
  return research > WORTH_BOOSTING_MS ? "research" : null;
}

export function affordable(state: PlayerState, cost: Readonly<Record<string, number>>): boolean {
  return RESOURCE_IDS.every((id) => state.resources[id] >= (cost[id] ?? 0));
}

/** Combien de cellules filles de cette sorte les réserves paient (99 au plus pour un prix nul). */
export function payable(state: PlayerState, troop: TroopId): number {
  const data = BALANCE.troops[troop];
  const units = (have: number, price: number): number =>
    price === 0 ? 99 : Math.floor(have / (price * MICRO));
  return Math.min(
    units(state.resources.sugar, data.cost.sugar),
    units(state.resources.bricks, data.cost.bricks),
    units(state.resources.proteins, data.proteins),
  );
}

/** Les étapes de la saison dont le rapport donne le jour, dans l'ordre où elles arrivent. */
const MILESTONES: readonly string[] = [
  "premier organite au niveau maximum",
  "tous les organites au niveau maximum",
  "première évolution au niveau maximum",
  "toutes les évolutions disponibles au maximum",
  "première cellule de rang 2",
  "zone de minuit atteinte",
  "zone crépusculaire atteinte",
  "zone éclairée atteinte",
  "premier Léviathan vaincu",
  "Officier d'alliance",
  "sortie des eaux",
];

/** Aucune étape encore atteinte. */
export function noMilestones(): Record<string, number | null> {
  return Object.fromEntries(MILESTONES.map((name) => [name, null]));
}
