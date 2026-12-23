import {
  playerCell,
  oceanPredators,
  oceanRivals,
  playerDeposits,
  reachableDeposits,
  reachablePredators,
  seasonDay,
  seenOrganisms,
  zoneAt,
} from "@o27/core";
import type { Deposit, OceanCell, Place, PlayerState, Predator, Prey, Rival } from "@o27/core";
import {
  depositTarget,
  placeTarget,
  predatorKeys,
  predatorTarget,
  preyTarget,
  rivalTarget,
  sideOf,
} from "./cutTargets";
import type { CutShow, CutSide, CutTarget } from "./cutTargets";
import type { MapFilter } from "./mapFilter";
import { translate } from "./text";
import type { Lang } from "./text";

interface At {
  readonly id: string;
  readonly side: CutSide;
  readonly x: number;
  readonly y: number;
}

export type Being = At &
  (
    | { readonly kind: "rival"; readonly rival: Rival }
    | { readonly kind: "deposit"; readonly deposit: Deposit }
    | { readonly kind: "predator"; readonly predator: Predator }
  );

export type NearBeing = At &
  (
    | { readonly kind: "place"; readonly place: Place }
    | { readonly kind: "prey"; readonly prey: Prey }
  );

export interface FarBeing {
  readonly side: CutSide;
  readonly x: number;
  readonly y: number;
}

export function oceanBeings(state: PlayerState, show: CutShow, filter: MapFilter): Being[] {
  const home = playerCell(state);
  const found: Being[] = [];
  for (const rival of oceanRivals(state)) {
    const side = sideOf(state, rival);
    if (!filter[side === "ally" ? "allies" : "rivals"]) continue;
    found.push({ kind: "rival", rival, id: rival.id, side, x: rival.x, y: rival.y });
  }
  if (filter.deposits) {
    for (const deposit of reachableDeposits(state)) {
      const { id, x, y } = deposit;
      found.push({ kind: "deposit", deposit, id, side: "pve", x, y });
    }
  }
  if (show.predators) {
    for (const predator of reachablePredators(state)) {
      const { id, x, y } = predator;
      found.push({ kind: "predator", predator, id, side: "pve", x, y });
    }
  }
  const far = (being: Being): number => (being.x - home.x) ** 2 + (being.y - home.y) ** 2;
  return found.sort((a, b) => far(a) - far(b) || a.id.localeCompare(b.id));
}

export function higherBeings(state: PlayerState, show: CutShow, filter: MapFilter): FarBeing[] {
  const above = (zone: number): boolean => zone > state.zone;
  const pve = ({ x, y }: { readonly x: number; readonly y: number }): FarBeing => ({
    side: "pve",
    x,
    y,
  });
  const found: FarBeing[] = [];
  if (filter.rivals) {
    for (const organism of seenOrganisms(state, seasonDay(state, state.now))) {
      if (above(organism.zone)) found.push(pve(organism));
    }
  }
  if (filter.deposits) {
    for (const deposit of playerDeposits(state, state.now)) {
      if (above(deposit.zone)) found.push(pve(deposit));
    }
  }
  if (show.predators) {
    for (const predator of oceanPredators(state.worldSeed, state.now)) {
      if (above(predator.zone)) found.push(pve(predator));
    }
  }
  return found;
}

export function beingTarget(state: PlayerState, being: Being | NearBeing): CutTarget {
  switch (being.kind) {
    case "rival":
      return rivalTarget(state, being.rival);
    case "deposit":
      return depositTarget(state, being.deposit);
    case "predator":
      return predatorTarget(state, being.predator);
    case "place":
      return placeTarget(state, being.place);
    case "prey":
      return preyTarget(state, being.prey);
  }
}

export function beingName(being: Being | NearBeing, lang: Lang): string {
  switch (being.kind) {
    case "rival":
      return being.rival.name;
    case "deposit":
      return translate(lang, `deposit.${being.deposit.kind}.name`);
    case "predator":
      return translate(lang, predatorKeys(being.predator.level).name);
    case "place":
      return translate(lang, `place.${being.place.kind}.name`);
    case "prey":
      return translate(lang, `prey.${being.prey.kind}.name`);
  }
}

export function beingAt(
  beings: readonly Being[],
  spot: { readonly x: number; readonly y: number },
  reach: number,
): Being | null {
  let best: Being | null = null;
  let near = reach;
  for (const being of beings) {
    const far = Math.hypot(being.x - spot.x, being.y - spot.y);
    if (far > near) continue;
    near = far;
    best = being;
  }
  return best;
}

export type Touched =
  | { readonly kind: "being"; readonly id: string }
  | { readonly kind: "cell"; readonly cell: OceanCell }
  | null;

export function touchedAt(
  beings: readonly Being[],
  point: { readonly x: number; readonly y: number },
  { reach, moving }: { readonly reach: number; readonly moving: boolean },
): Touched {
  const being = beingAt(beings, point, reach);
  if (being !== null) return { kind: "being", id: being.id };
  const cell = { x: Math.round(point.x), y: Math.round(point.y) };
  if (!moving || zoneAt(cell.x, cell.y) < 0) return null;
  return { kind: "cell", cell };
}

export function rivalAtCell(
  state: PlayerState,
  spot: { readonly x: number; readonly y: number },
): Rival | null {
  return oceanRivals(state).find((rival) => rival.x === spot.x && rival.y === spot.y) ?? null;
}
