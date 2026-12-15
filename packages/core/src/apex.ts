/**
 * La course à l'APEX : la fin de la saison se joue sur la terre ferme. Depuis la zone éclairée,
 * avec ses quatorze organites au niveau 20 (« l'APEX c'est le 20 sur 20 », ADR 0104), la lignée
 * du joueur peut sortir des eaux, quel que soit le jour (décision 2A). C'est long et très
 * cher ; les premiers arrivés sont les mieux récompensés. La lignée qui prend pied sur la
 * terre dépend des gènes que le joueur a travaillés : aucune forme aquatique ne gagne.
 */
import { BALANCE, GENE_FAMILIES, ORGANELLE_IDS, RESOURCE_IDS } from "@o27/data";
import type { ApexLineage, GeneFamily, ResourceId } from "@o27/data";
import { earnChest } from "./chests";
import { familyGenes } from "./genes";
import { ZONE_COUNT, rankOf } from "./ocean";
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

/**
 * Les organites qui ne sont pas encore au niveau de l'APEX, le moins avancé d'abord (à égalité,
 * l'ordre de la table). Le niveau bâti compte : un chantier en cours ne suffit pas. L'écran les
 * montre en chemin, même quand la zone retient encore le joueur.
 */
export function apexNeeds(state: PlayerState): OrganelleNeed[] {
  const level = RULES.allBuildingsLevel;
  return ORGANELLE_IDS.filter((id) => state.organelles[id] < level)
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
 * Instant où un organisme simulé prend pied sur la terre ferme ; l'infini s'il n'y arrive pas
 * cette saison. Les plus ambitieux sortent les premiers, quelques dizaines par jour.
 */
function arrivalOf(state: PlayerState, slot: number): number {
  const rank = rankOf(state.worldSeed, slot);
  const last = BALANCE.ocean.zones[ZONE_COUNT - 1];
  if (last === undefined || rank >= last.entrants) return Number.POSITIVE_INFINITY;
  return (
    state.seasonStart +
    (SIMULATED.firstDay - 1) * DAY_MS +
    Math.floor((rank * DAY_MS) / SIMULATED.perDay)
  );
}

/**
 * Combien ont pris pied avant l'instant `at` : les organismes simulés du monde, ses 500 places
 * toutes comptées (les mêmes pour tout le monde), et les humains dont la sortie est connue du
 * serveur, le joueur à part. Au même instant, un humain passe avant un autre si sa place dans
 * l'océan est plus petite que `slot`.
 */
function landedBefore(state: PlayerState, at: number, slot: number): number {
  let count = 0;
  for (let other = 0; other < BALANCE.world.organisms; other++) {
    if (arrivalOf(state, other) <= at) count += 1;
  }
  for (const landing of state.crowd?.landings ?? []) {
    if (landing.slot === state.slot) continue;
    if (landing.at < at || (landing.at === at && landing.slot < slot)) count += 1;
  }
  return count;
}

/** Nombre d'organismes, simulés ou humains, déjà sortis des eaux à cet instant. */
export function apexArrivals(state: PlayerState, at: number): number {
  return landedBefore(state, at, Number.POSITIVE_INFINITY);
}

/** Ce que rapporte une place à l'arrivée ; `null` au-delà des places récompensées. */
export function apexRewardFor(place: number): {
  readonly boosts: number;
  readonly sugar: number;
  readonly bricks: number;
  readonly proteins: number;
} | null {
  const band = RULES.rewards.find((entry) => place <= entry.toPlace);
  if (place < 1 || band === undefined) return null;
  return {
    boosts: band.boosts,
    sugar: band.sugar * MICRO,
    bricks: band.bricks * MICRO,
    proteins: band.proteins * MICRO,
  };
}

/**
 * Instant où la sortie des eaux en cours s'achève ; l'infini s'il n'y en a pas. Quand le serveur
 * donne la foule sans les sorties des autres, l'arrivée attend de les connaître : elle se fait
 * à la visite qui les apporte, à sa place, comptée à l'instant de l'arrivée.
 */
export function apexDue(state: PlayerState): number {
  if (state.apex === null || state.apex.place !== 0) return Number.POSITIVE_INFINITY;
  if (state.crowd !== undefined && state.crowd.landings === undefined) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.max(state.apex.endsAt, state.now);
}

/**
 * La lignée prend pied sur la terre ferme : sa place est fixée, et son coffre l'attend. La place
 * se compte à l'instant de l'arrivée (`endsAt`), quel que soit le moment du calcul : tout humain
 * arrivé avant est parti au moins une sortie plus tôt, sa sortie est donc déjà écrite en base.
 * Deux humains n'ont jamais la même place : celui qui arrive après compte l'autre en plus.
 */
export function apexLand(state: PlayerState, at: number): Step {
  if (state.apex === null || state.apex.place !== 0) return { state, events: [] };
  const place = landedBefore(state, state.apex.endsAt, state.slot) + 1;
  const lineage = apexLineage(state);
  const events: GameEvent[] = [{ type: "apexReached", at, place, lineage }];
  let current: PlayerState = { ...state, apex: { ...state.apex, place } };
  const reward = apexRewardFor(place);
  if (reward !== null) {
    const chest = earnChest(current, { kind: "apex", at, level: place, energy: 0, ...reward });
    current = chest.state;
    events.push(...chest.events);
  }
  return { state: current, events };
}
