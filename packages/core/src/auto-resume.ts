import { BALANCE } from "@o27/data";
import { energyAt, enoughEnergyAt, inFirstHour, keptEnergy } from "./energy";
import { autoHarvest } from "./expeditions";
import { sortiesOf } from "./sorties";
import type { PlayerState, Step } from "./types";
import { placeOffer, visiblePlaces } from "./world";

const AWAY_MS = BALANCE.expedition.autoAwayHours * 3_600_000;
const NEVER = Number.POSITIVE_INFINITY;

const inOcean = (place: string): boolean => /^[dv]:/.test(place);

export const stillAwaited = (state: PlayerState, at: number): boolean =>
  at <= (state.presence?.at ?? at) + AWAY_MS;

const onHold = (state: PlayerState): boolean => state.move !== null || inFirstHour(state);

export function harvestAgain(state: PlayerState, place: string): Step {
  const step = autoHarvest(state, { place });
  const gone = sortiesOf(step.state, "expedition").some((trip) => trip.auto === true);
  const autoNext = state.autoHarvest && !gone ? place : null;
  return { ...step, state: { ...step.state, autoNext } };
}

function leavableAt(state: PlayerState, place: string): readonly number[] {
  const ready = (cost: number): number =>
    enoughEnergyAt(state, cost + keptEnergy(state, state.now));
  if (inOcean(place)) return [ready(BALANCE.ocean.deposit.energy)];
  return visiblePlaces(state.worldSeed, state.slot).map((entry) =>
    Math.max(state.placeReadyAt[entry.id] ?? 0, ready(placeOffer(entry).energy)),
  );
}

export function resumeHarvest(state: PlayerState): Step {
  const waiting: Step = { state, events: [] };
  const { autoNext, now } = state;
  if (autoNext === null || onHold(state)) return waiting;
  const ready = { ...state, ...energyAt(state, now) };
  if (!leavableAt(ready, autoNext).some((at) => at <= now)) return waiting;
  const step = harvestAgain(ready, autoNext);
  return step.state.autoNext === null ? step : waiting;
}

export function harvestResumesAt(state: PlayerState): number {
  if (state.autoNext === null || onHold(state)) return NEVER;
  const later = leavableAt(state, state.autoNext).filter((at) => at > state.now);
  const next = Math.min(...later, NEVER);
  return stillAwaited(state, next) ? next : NEVER;
}
