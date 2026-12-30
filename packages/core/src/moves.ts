/**
 * Changer de case dans l'océan (R-141, spécification partie 9) : le petit déplacement, lent et
 * payé au départ, vers une case libre de sa zone ; et « Remonter », qui fait changer de zone.
 * La cellule reste à sa case pendant le trajet : une attaque vise le joueur, pas une case.
 */
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { OrderType } from "@o27/data";
import { awaitedFromHere } from "./auto-resume";
import { clearOfOthers, nearestCell } from "./nearest";
import {
  ZONE_COUNT,
  cellDistance,
  cellIn,
  migrateOffer,
  playerCell,
  ringCells,
  zoneAt,
} from "./ocean";
import { isGuestPlace } from "./places";
import { attackImminent, attackWarning } from "./protection";
import { seenOrganisms } from "./seen-organisms";
import { SORTIE_ORDERS } from "./sorties";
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
export function cellsOut(state: PlayerState): boolean {
  return state.sorties.length > 0 || state.escort !== null;
}

/** Les ordres qui envoient des cellules dehors : refusés pendant un trajet. */
const OUTBOUND: ReadonlySet<OrderType> = new Set([...SORTIE_ORDERS, "reinforceAlly"]);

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
  const home = playerCell(state);
  if (home.x === cell.x && home.y === cell.y) return false;
  return hasRoom(state, cell, at);
}

function hasRoom(state: PlayerState, cell: OceanCell, at: number): boolean {
  if (zoneAt(cell.x, cell.y) !== state.zone) return false;
  return clearOfOthers(seenOrganisms(state, seasonDay(state, at)), state.slot, cell);
}

function freeFrom(state: PlayerState, wanted: OceanCell): OceanCell {
  return nearestCell(wanted, MOVE.searchCells, (cell) => hasRoom(state, cell, state.now)) ?? wanted;
}

export function arrivalIn(state: PlayerState, zone: number): OceanCell {
  return freeFrom({ ...state, zone }, cellIn(state.worldSeed, state.slot, zone));
}

export function guestCell(state: PlayerState, friend: OceanCell): OceanCell | null {
  if (!isGuestPlace(state.slot) || zoneAt(friend.x, friend.y) !== state.zone) return null;
  const { nearCells, farCells } = BALANCE.ocean.friend;
  const cells = ringCells(state.worldSeed, state.zone);
  let closest: OceanCell | null = null;
  let closestDistance = Number.POSITIVE_INFINITY;
  for (let index = state.slot; index < cells.length; index += BALANCE.world.guests) {
    const cell = cells[index];
    if (cell === undefined) break;
    const distance = cellDistance(friend, cell);
    if (distance < nearCells || distance >= closestDistance) continue;
    if (!hasRoom(state, cell, state.now)) continue;
    if (distance <= farCells) return cell;
    closest = cell;
    closestDistance = distance;
  }
  return closest;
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
  return nearestCell(cell, MOVE.searchCells, (candidate) => cellFree(state, candidate, at));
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
  return { state: awaitedFromHere({ ...ready, move: null, place: landed }), events: [event] };
}

/** Les refus de « Remonter ». */
export type MigrateRefusal = Extract<
  OrderErrorCode,
  "moving" | "surface" | "zoneClosed" | "underAttack" | "busy" | "insufficient"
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
  if (attackWarning(state) !== null) return "underAttack";
  // On ne déménage pas en laissant des cellules dehors.
  if (state.sorties.length > 0) return "busy";
  if (RESOURCE_IDS.some((id) => state.resources[id] < offer.cost[id])) return "insufficient";
  return null;
}

export function migrateArrival(state: PlayerState): OceanCell | null {
  const offer = migrateOffer(state, state.now);
  return offer === null ? null : arrivalIn(state, offer.zone);
}

export function placeOnArrival(
  state: PlayerState,
  zone: number,
  arrival: OceanCell,
): OceanCell | null {
  const usual = cellIn(state.worldSeed, state.slot, zone);
  return arrival.x === usual.x && arrival.y === usual.y ? null : arrival;
}

export function settleNewborn(state: PlayerState, friend?: OceanCell): PlayerState {
  const near = friend === undefined ? null : guestCell(state, friend);
  const arrival = near ?? arrivalIn(state, state.zone);
  return { ...state, place: placeOnArrival(state, state.zone, arrival) };
}

export function migrate(state: PlayerState): Outcome {
  const blocked = migrateBlocked(state);
  const offer = migrateOffer(state, state.now);
  const arrival = migrateArrival(state);
  if (blocked !== null || offer === null || arrival === null) {
    return { error: blocked ?? "surface" };
  }
  return {
    state: awaitedFromHere({
      ...state,
      zone: offer.zone,
      place: placeOnArrival(state, offer.zone, arrival),
      resources: {
        sugar: state.resources.sugar - offer.cost.sugar,
        bricks: state.resources.bricks - offer.cost.bricks,
        proteins: state.resources.proteins - offer.cost.proteins,
      },
    }),
    events: [{ type: "migrated", at: state.now, zone: offer.zone }],
  };
}
