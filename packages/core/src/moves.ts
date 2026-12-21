/**
 * Changer de case dans l'océan (R-141, spécification partie 9) : le petit déplacement, lent et
 * payé au départ, vers une case libre de sa zone ; et « Remonter », qui fait changer de zone.
 * La cellule reste à sa case pendant le trajet : une attaque vise le joueur, pas une case.
 */
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { OrderType } from "@o27/data";
import {
  ZONE_COUNT,
  cellDistance,
  cellIn,
  migrateOffer,
  playerCell,
  richWaters,
  richWeek,
  seenOrganisms,
  zoneAt,
} from "./ocean";
import type { RichWater } from "./ocean";
import { attackImminent } from "./protection";
import { MICRO } from "./types";
import type { GameEvent, OceanCell, OrderErrorCode, PlayerState, Step } from "./types";
import { seasonDay } from "./unlock";

const MOVE = BALANCE.ocean.move;
const HOUR_MS = 3_600_000;

type Outcome = Step | { readonly error: OrderErrorCode };

/** Ce que seul le serveur sait pour juger un déplacement. */
export interface MoveContext {
  /** Une attaque d'un autre joueur vise celui-ci et attend encore son combat. */
  readonly underAttack?: boolean;
}

/** Des cellules du joueur sont dehors : on ne part pas en les laissant. */
function cellsOut(state: PlayerState): boolean {
  return (
    state.expedition !== null || state.hunt !== null || state.raid !== null || state.escort !== null
  );
}

/** Les ordres qui envoient des cellules dehors : refusés pendant un trajet. */
const OUTBOUND: ReadonlySet<OrderType> = new Set<OrderType>([
  "sendExpedition",
  "sendHunt",
  "sendRaid",
  "gather",
  "huntPredator",
  "tamePredator",
  "huntLeviathan",
  "reinforceAlly",
]);

/** Les refus d'un petit déplacement. */
export type MoveRefusal = Extract<
  OrderErrorCode,
  "moving" | "otherZone" | "underAttack" | "busy" | "cellTaken" | "insufficient"
>;

/** Vrai si l'ordre doit attendre la fin du trajet. */
export function waitsForMove(state: PlayerState, order: OrderType): boolean {
  return state.move !== null && (OUTBOUND.has(order) || order === "migrate");
}

/**
 * Une case est libre si elle est dans la zone du joueur, si ce n'est pas la sienne, et si aucun
 * autre organisme, simulé ou humain, n'est à moins de `clearance` cases.
 */
export function cellFree(state: PlayerState, cell: OceanCell, at: number): boolean {
  if (zoneAt(cell.x, cell.y) !== state.zone) return false;
  const home = playerCell(state);
  if (home.x === cell.x && home.y === cell.y) return false;
  const near = MOVE.clearance * MOVE.clearance;
  for (const organism of seenOrganisms(state, seasonDay(state, at))) {
    if (organism.slot === state.slot) continue;
    if ((organism.x - cell.x) ** 2 + (organism.y - cell.y) ** 2 < near) return false;
  }
  return true;
}

/** La case libre d'une eau riche la plus proche de la cellule ; `null` si le disque est plein. */
function nearestFreeIn(state: PlayerState, water: RichWater, at: number): OceanCell | null {
  const home = playerCell(state);
  const cells: OceanCell[] = [];
  for (let dx = -water.radius; dx <= water.radius; dx += 1) {
    for (let dy = -water.radius; dy <= water.radius; dy += 1) {
      if (dx * dx + dy * dy <= water.radius * water.radius) {
        cells.push({ x: water.x + dx, y: water.y + dy });
      }
    }
  }
  cells.sort((a, b) => cellDistance(home, a) - cellDistance(home, b) || a.x - b.x || a.y - b.y);
  return cells.find((cell) => cellFree(state, cell, at)) ?? null;
}

/**
 * Où déménager vers les eaux riches de sa zone, cette semaine : pour chaque eau qui ne tient pas
 * déjà la cellule, sa case libre la plus proche ; la plus proche d'abord.
 */
export function richWaterSpots(state: PlayerState, at = state.now): OceanCell[] {
  const home = playerCell(state);
  const spots: OceanCell[] = [];
  if (state.zone >= ZONE_COUNT) return spots;
  for (const water of richWaters(state.worldSeed, state.zone, richWeek(state.seasonStart, at))) {
    if ((water.x - home.x) ** 2 + (water.y - home.y) ** 2 <= water.radius ** 2) continue;
    const spot = nearestFreeIn(state, water, at);
    if (spot !== null) spots.push(spot);
  }
  return spots.sort((a, b) => cellDistance(home, a) - cellDistance(home, b));
}

export interface MoveOffer {
  /** Distance à parcourir, en cases. */
  readonly distance: number;
  readonly cost: Readonly<Record<"sugar" | "bricks", number>>;
  readonly durationMs: number;
  /** L'heure d'arrivée si l'on part maintenant. */
  readonly arrivesAt: number;
}

/**
 * Ce que coûte et dure le trajet jusqu'à cette case : un prix par case parcourue, propre à la
 * zone, et une durée telle que traverser la zone d'un bout à l'autre prend `crossHours`.
 */
export function moveOffer(state: PlayerState, cell: OceanCell): MoveOffer {
  const distance = Math.max(1, cellDistance(playerCell(state), cell));
  const price = MOVE.perCell[state.zone] ?? MOVE.perCell[MOVE.perCell.length - 1];
  const diameter = 2 * (BALANCE.ocean.zones[state.zone]?.outer ?? 1);
  const durationMs = Math.round((distance * MOVE.crossHours * HOUR_MS) / diameter);
  return {
    distance,
    cost: {
      sugar: distance * (price?.sugar ?? 0) * MICRO,
      bricks: distance * (price?.bricks ?? 0) * MICRO,
    },
    durationMs,
    arrivesAt: state.now + durationMs,
  };
}

/**
 * Pourquoi la cellule ne peut pas partir vers cette case maintenant ; `null` si elle le peut.
 * `attacked` : le serveur sait qu'une attaque d'un autre joueur l'attend.
 */
export function moveBlocked(
  state: PlayerState,
  cell: OceanCell,
  attacked: boolean,
): MoveRefusal | null {
  if (state.move !== null) return "moving";
  if (zoneAt(cell.x, cell.y) !== state.zone) return "otherZone";
  if (attacked || attackImminent(state)) return "underAttack";
  if (cellsOut(state)) return "busy";
  if (!cellFree(state, cell, state.now)) return "cellTaken";
  const { cost } = moveOffer(state, cell);
  if (state.resources.sugar < cost.sugar || state.resources.bricks < cost.bricks) {
    return "insufficient";
  }
  return null;
}

/** Partir vers une case libre de sa zone. Le prix est payé tout de suite. */
export function startMove(state: PlayerState, cell: OceanCell, attacked: boolean): Outcome {
  const blocked = moveBlocked(state, cell, attacked);
  if (blocked !== null) return { error: blocked };
  const { cost, arrivesAt } = moveOffer(state, cell);
  return {
    state: {
      ...state,
      resources: {
        ...state.resources,
        sugar: state.resources.sugar - cost.sugar,
        bricks: state.resources.bricks - cost.bricks,
      },
      move: { x: cell.x, y: cell.y, startsAt: state.now, arrivesAt },
    },
    events: [{ type: "moveStarted", at: state.now, x: cell.x, y: cell.y, arrivesAt }],
  };
}

/**
 * La case libre la plus proche de celle visée, à `searchCells` cases au plus, en tournant autour
 * d'elle anneau par anneau, toujours dans le même ordre : aucun tirage.
 */
export function nearestFree(state: PlayerState, cell: OceanCell, at: number): OceanCell | null {
  if (cellFree(state, cell, at)) return { x: cell.x, y: cell.y };
  for (let ring = 1; ring <= MOVE.searchCells; ring += 1) {
    let best: OceanCell | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let dx = -ring; dx <= ring; dx += 1) {
      for (let dy = -ring; dy <= ring; dy += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const candidate = { x: cell.x + dx, y: cell.y + dy };
        const distance = dx * dx + dy * dy;
        if (distance < bestDistance && cellFree(state, candidate, at)) {
          best = candidate;
          bestDistance = distance;
        }
      }
    }
    if (best !== null) return best;
  }
  return null;
}

/**
 * L'arrivée : la cellule s'installe à la case visée ; si elle a été prise entre-temps, à la
 * case libre la plus proche. Si rien n'est libre alentour (rarissime), à la case visée.
 */
export function moveArrives(ready: PlayerState, at: number): Step {
  const move = ready.move;
  if (move === null) return { state: ready, events: [] };
  const landed = nearestFree({ ...ready, move: null }, move, at) ?? { x: move.x, y: move.y };
  const event: GameEvent = { type: "cellMoved", at, x: landed.x, y: landed.y };
  return { state: { ...ready, move: null, place: landed }, events: [event] };
}

/** Les refus de « Remonter ». */
export type MigrateRefusal = Extract<
  OrderErrorCode,
  "moving" | "surface" | "zoneClosed" | "busy" | "insufficient"
>;

/**
 * Pourquoi la cellule ne peut pas remonter maintenant ; `null` si elle le peut. L'écran s'en
 * sert pour dire le refus avant que le joueur ne touche le bouton.
 */
export function migrateBlocked(state: PlayerState): MigrateRefusal | null {
  // Comme pour tout ordre qui attend la fin d'un trajet.
  if (waitsForMove(state, "migrate")) return "moving";
  const offer = migrateOffer(state, state.now);
  if (offer === null || offer.zone >= ZONE_COUNT) return "surface";
  if (!offer.open) return "zoneClosed";
  // On ne déménage pas en laissant des cellules dehors.
  if (state.expedition !== null || state.hunt !== null || state.raid !== null) return "busy";
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) return "insufficient";
  return null;
}

/**
 * La case où l'on arrive en remontant : la case habituelle de sa place dans la zone suivante
 * (la case propre est oubliée) ; `null` sous la surface.
 */
export function migrateArrival(state: PlayerState): OceanCell | null {
  const offer = migrateOffer(state, state.now);
  return offer === null ? null : cellIn(state.worldSeed, state.slot, offer.zone);
}

/** Remonter d'une zone : la cellule s'installe plus près de la surface, pour de bon. */
export function migrate(state: PlayerState): Outcome {
  const blocked = migrateBlocked(state);
  const offer = migrateOffer(state, state.now);
  if (blocked !== null || offer === null) return { error: blocked ?? "surface" };
  // La case d'arrivée existe : on le vérifie avant de payer.
  migrateArrival(state);
  return {
    state: {
      ...state,
      zone: offer.zone,
      // On arrive à la case habituelle de sa place dans la nouvelle zone.
      place: null,
      resources: {
        sugar: state.resources.sugar - offer.cost.sugar,
        bricks: state.resources.bricks - offer.cost.bricks,
        proteins: state.resources.proteins - offer.cost.proteins,
      },
    },
    events: [{ type: "migrated", at: state.now, zone: offer.zone }],
  };
}
