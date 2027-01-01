import {
  crowdStamp,
  higherDeposits,
  higherRivals,
  playerCell,
  oceanPredators,
  oceanRivals,
  predatorInReach,
  reachableDeposits,
  reachablePredators,
  zoneAt,
} from "@o27/core";
import type { Deposit, OceanCell, Place, PlayerState, Predator, Prey, Rival } from "@o27/core";
import {
  depositTarget,
  placeTarget,
  predatorTarget,
  preyTarget,
  rivalTarget,
  sideOf,
} from "./cutTargets";
import type { CutShow, CutSide, CutTarget } from "./cutTargets";
import { SHOW_ALL } from "./mapFilter";
import type { MapFilter } from "./mapFilter";
import { isProtected, protectedCount } from "./shelter";

const MINUTE_MS = 60_000;

interface At {
  readonly id: string;
  readonly side: CutSide;
  readonly x: number;
  readonly y: number;
  readonly isProtected?: boolean;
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

export function oceanMarks(state: PlayerState): readonly unknown[] {
  const { x, y } = playerCell(state);
  return [
    Math.floor(state.now / MINUTE_MS),
    state.zone,
    x,
    y,
    state.tier,
    state.alliance?.banner,
    Object.entries(state.taken).join(),
    crowdStamp(state),
    protectedCount(state),
  ];
}

const isShown = ({ kind, side }: Being, filter: MapFilter): boolean => {
  if (kind === "rival") return filter[side === "ally" ? "allies" : "rivals"];
  return kind !== "deposit" || filter.deposits;
};

export function shownBeings(all: readonly Being[], filter: MapFilter): readonly Being[] {
  return filter === SHOW_ALL ? all : all.filter((being) => isShown(being, filter));
}

export function oceanBeings(
  state: PlayerState,
  show: CutShow,
  filter: MapFilter,
): readonly Being[] {
  const home = playerCell(state);
  const found: Being[] = [];
  for (const rival of oceanRivals(state)) {
    const { id, x, y } = rival;
    const side = sideOf(state, rival);
    found.push({ kind: "rival", rival, id, side, x, y, isProtected: isProtected(state, id) });
  }
  for (const deposit of reachableDeposits(state)) {
    const { id, x, y } = deposit;
    found.push({ kind: "deposit", deposit, id, side: "pve", x, y });
  }
  if (show.predators) {
    for (const predator of reachablePredators(state)) {
      const { id, x, y } = predator;
      found.push({ kind: "predator", predator, id, side: "pve", x, y });
    }
  }
  const far = (being: Being): number => (being.x - home.x) ** 2 + (being.y - home.y) ** 2;
  found.sort((a, b) => far(a) - far(b) || a.id.localeCompare(b.id));
  return shownBeings(found, filter);
}

export function higherBeings(state: PlayerState, show: CutShow, filter: MapFilter): FarBeing[] {
  const pve = ({ x, y }: { readonly x: number; readonly y: number }): FarBeing => ({
    side: "pve",
    x,
    y,
  });
  const found: FarBeing[] = [];
  for (const rival of higherRivals(state)) {
    const side = sideOf(state, rival);
    if (filter[side === "ally" ? "allies" : "rivals"]) found.push({ side, x: rival.x, y: rival.y });
  }
  if (filter.deposits) found.push(...higherDeposits(state).map(pve));
  if (show.predators) {
    for (const predator of oceanPredators(state.worldSeed, state.now)) {
      if (!predatorInReach(state, predator)) found.push(pve(predator));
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

const DOT_REACH_PX = 10;

export function dotUnder(
  dots: readonly Being[],
  point: { readonly x: number; readonly y: number },
  {
    ring,
    cell,
  }: { readonly ring: { readonly x: number; readonly y: number } | null; readonly cell: number },
): Being | null {
  const dot = beingAt(dots, point, DOT_REACH_PX / cell);
  if (dot === null || ring === null) return dot;
  const far = (spot: { readonly x: number; readonly y: number }): number =>
    Math.hypot(spot.x - point.x, spot.y - point.y);
  return far(dot) <= far(ring) + 1 / cell ? dot : null;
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

export function rivalAsked(
  state: PlayerState,
  spot: { readonly x: number; readonly y: number },
  id: string | undefined,
): string | null {
  if (id === undefined) return rivalAtCell(state, spot)?.id ?? null;
  return oceanRivals(state).some((rival) => rival.id === id) ? id : null;
}
