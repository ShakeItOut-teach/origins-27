/**
 * La course à l'APEX : la fin de la saison se joue sur la terre ferme. Depuis la zone éclairée,
 * avec ses quatorze organites au niveau 20 (« l'APEX c'est le 20 sur 20 », ADR 0104), la lignée
 * du joueur peut sortir des eaux, quel que soit le jour (décision 2A). C'est long et très
 * cher. Prendre pied sur la terre ferme fixe sa place, sans coffre (ADR 0115). La lignée qui
 * prend pied sur la terre dépend des gènes que le joueur a travaillés : aucune forme aquatique
 * ne gagne.
 */
import { BALANCE, GENE_FAMILIES, ORGANELLE_IDS, RESOURCE_IDS, RETIRED_ORGANELLES } from "@o27/data";
import type { ApexLineage, GeneFamily, OrganelleId, ResourceId } from "@o27/data";
import { familyGenes } from "./genes";
import { ZONE_COUNT, rankOf } from "./ocean";
import { awaitsRank } from "./open-organelles";
import { DAY_MS, MICRO } from "./types";
import type { GameEvent, OrderErrorCode, OrganelleNeed, PlayerState, Step } from "./types";

const RULES = BALANCE.apex;
/** Le rythme des organismes simulés qui sortent des eaux : il ne s'applique qu'à eux. */
const SIMULATED = RULES.simulated;
const HOUR_MS = 3_600_000;

/** Les lignées de la terre ferme, par famille dominante puis par seconde famille. */
const LINEAGES: Readonly<Record<GeneFamily, Readonly<Record<GeneFamily | "none", ApexLineage>>>> = {
  predation: {
    none: "tyrannosaur",
    predation: "tyrannosaur",
    mobility: "dromaeosaur",
    resilience: "tyrannosaur",
    metabolism: "tyrannosaur",
  },
  resilience: {
    none: "ankylosaur",
    resilience: "ankylosaur",
    predation: "triceratops",
    mobility: "stegosaur",
    metabolism: "ankylosaur",
  },
  mobility: {
    none: "pterosaur",
    mobility: "pterosaur",
    predation: "earlyBird",
    resilience: "pterosaur",
    metabolism: "earlyBird",
  },
  metabolism: {
    none: "brachiosaur",
    metabolism: "brachiosaur",
    predation: "brachiosaur",
    mobility: "parasaurolophus",
    resilience: "brachiosaur",
  },
};

/** La lignée que les gènes du joueur dessinent : sa famille la plus forte, nuancée par la seconde. */
export function apexLineage(state: PlayerState): ApexLineage {
  // À égalité, l'ordre des familles départage : le résultat ne dépend jamais du hasard.
  const ranked = [...GENE_FAMILIES].sort(
    (one, other) => familyGenes(state, other) - familyGenes(state, one),
  );
  const first = ranked[0] ?? "metabolism";
  const next = ranked[1];
  const second = next !== undefined && familyGenes(state, next) > 0 ? next : "none";
  return LINEAGES[first][second];
}

export interface ApexOffer {
  readonly cost: Readonly<Record<ResourceId, number>>;
  readonly durationMs: number;
  readonly blocked: "locked" | "needsOrganelle" | "zoneClosed" | "busy" | null;
  /** Avec `needsOrganelle` : les organites sous le niveau demandé, le moins avancé d'abord. */
  readonly missing: readonly OrganelleNeed[];
}

/** Les organites que l'APEX demande au plus haut rang : tous, sauf ceux qui sont retirés (ADR 0135). */
export const APEX_ORGANELLES: readonly OrganelleId[] = ORGANELLE_IDS.filter(
  (id) => !RETIRED_ORGANELLES.includes(id),
);

/**
 * Les organites qui ne sont pas encore au niveau de l'APEX, le moins avancé d'abord (à égalité,
 * l'ordre de la table). Le niveau bâti compte : un chantier en cours ne suffit pas. L'écran les
 * montre en chemin, même quand la zone retient encore le joueur. Un organite retiré (ADR 0135)
 * n'est jamais demandé.
 */
export function apexNeeds(state: PlayerState): OrganelleNeed[] {
  const level = RULES.allBuildingsLevel;
  const low = APEX_ORGANELLES.filter((id) => state.organelles[id] < level);
  const open = low.filter((id) => !awaitsRank(state, id));
  return (open.length > 0 ? open : low)
    .sort((one, other) => state.organelles[one] - state.organelles[other])
    .map((organelle) => ({ organelle, level }));
}

/** Ce qui empêche de sortir des eaux, dans l'ordre : palier, sortie en cours, zone, organites. */
function apexBlock(state: PlayerState, missing: readonly OrganelleNeed[]): ApexOffer["blocked"] {
  if (state.tier < RULES.tier) return "locked";
  if (state.apex !== null) return "busy";
  if (state.zone < ZONE_COUNT - 1) return "zoneClosed";
  return missing.length > 0 ? "needsOrganelle" : null;
}

/** Ce qu'il faut pour sortir des eaux. */
export function apexOffer(state: PlayerState): ApexOffer {
  const needs = apexNeeds(state);
  const blocked = apexBlock(state, needs);
  return {
    cost: {
      sugar: RULES.cost.sugar * MICRO,
      bricks: RULES.cost.bricks * MICRO,
      proteins: RULES.cost.proteins * MICRO,
    },
    durationMs: RULES.hours * HOUR_MS,
    blocked,
    missing: blocked === "needsOrganelle" ? needs : [],
  };
}

/** Lancer la sortie des eaux. */
export function leaveWater(
  state: PlayerState,
): Step | { readonly error: OrderErrorCode; readonly missing?: readonly OrganelleNeed[] } {
  const offer = apexOffer(state);
  if (offer.blocked === "needsOrganelle") return { error: offer.blocked, missing: offer.missing };
  if (offer.blocked !== null) return { error: offer.blocked };
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) {
    return { error: "insufficient" };
  }
  return {
    state: {
      ...state,
      resources: {
        sugar: state.resources.sugar - offer.cost.sugar,
        bricks: state.resources.bricks - offer.cost.bricks,
        proteins: state.resources.proteins - offer.cost.proteins,
      },
      apex: { endsAt: state.now + offer.durationMs, place: 0 },
    },
    events: [],
  };
}

/**
 * Instant où l'organisme simulé de cette place prend pied sur la terre ferme ; l'infini s'il n'y
 * arrive pas cette saison. Les plus ambitieux sortent les premiers, quelques dizaines par jour.
 * Il ne dépend que du monde et du début de la saison.
 */
export function simulatedLandingAt(worldSeed: number, seasonStart: number, slot: number): number {
  const rank = rankOf(worldSeed, slot);
  const last = BALANCE.ocean.zones[ZONE_COUNT - 1];
  if (last === undefined || rank >= last.entrants) return Number.POSITIVE_INFINITY;
  return (
    seasonStart + (SIMULATED.firstDay - 1) * DAY_MS + Math.floor((rank * DAY_MS) / SIMULATED.perDay)
  );
}

/** Nombre d'organismes simulés déjà sortis des eaux à cet instant. */
export function apexArrivals(state: PlayerState, at: number): number {
  let count = 0;
  for (let slot = 0; slot < BALANCE.world.organisms; slot++) {
    if (slot !== state.slot && simulatedLandingAt(state.worldSeed, state.seasonStart, slot) <= at) {
      count += 1;
    }
  }
  return count;
}

/**
 * La lignée a pris pied sur la terre ferme : le joueur est un APEX. Il reste sur la même carte,
 * mais les événements qui le touchent lui rapportent plus (ADR 0115, décision 5).
 */
export function onLand(state: PlayerState): boolean {
  return state.apex !== null && state.apex.place > 0;
}

/** Instant où la sortie des eaux en cours s'achève ; l'infini s'il n'y en a pas. */
export function apexDue(state: PlayerState): number {
  return state.apex !== null && state.apex.place === 0
    ? state.apex.endsAt
    : Number.POSITIVE_INFINITY;
}

/**
 * La lignée prend pied sur la terre ferme : sa place est fixée. Elle ne gagne plus de coffre
 * (ADR 0115, décision 1) ; un coffre de l'APEX gagné avant reste dans la liste du joueur.
 */
export function apexLand(state: PlayerState, at: number): Step {
  if (state.apex === null || state.apex.place !== 0) return { state, events: [] };
  const place = apexArrivals(state, at) + 1;
  const events: GameEvent[] = [{ type: "apexReached", at, place, lineage: apexLineage(state) }];
  return { state: { ...state, apex: { ...state.apex, place } }, events };
}
