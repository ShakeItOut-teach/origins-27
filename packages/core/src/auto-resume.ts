import { BALANCE } from "@o27/data";
import { energyAt, enoughEnergyAt, inFirstHour } from "./energy";
import { autoHarvest, nearDeposits } from "./expeditions";
import { sortiesOf } from "./sorties";
import type { PlayerState, Step } from "./types";
import { visiblePlaces } from "./world";

const AWAY_MS = BALANCE.expedition.autoAwayHours * 3_600_000;
const RETRY_MS = BALANCE.energy.perPoint * BALANCE.energy.regenSeconds * 1000;
const NEVER = Number.POSITIVE_INFINITY;

const inOcean = (place: string): boolean => /^[dv]:/.test(place);

const stillAwaited = (state: PlayerState, at: number): boolean =>
  at <= (state.presence?.at ?? at) + AWAY_MS;

const onHold = (state: PlayerState): boolean => state.move !== null || inFirstHour(state);

export function harvestAgain(state: PlayerState, place: string): Step {
  const step = autoHarvest(state, { place });
  const gone = sortiesOf(step.state, "expedition").some((trip) => trip.auto === true);
  const autoNext = state.autoHarvest && !gone ? place : null;
  return { ...step, state: { ...step.state, autoNext } };
}

const nearHere = (state: PlayerState, place: string): string =>
  inOcean(place) ? (nearDeposits(state)[0]?.id ?? place) : place;

export function awaitedFromHere(state: PlayerState): PlayerState {
  const { autoNext } = state;
  return autoNext === null ? state : { ...state, autoNext: nearHere(state, autoNext) };
}

export function harvestToCome(state: PlayerState): string | null {
  if (sortiesOf(state, "expedition").some((trip) => !trip.cancelled)) return null;
  const last = state.reports.find((report) => report.kind === "harvest")?.who;
  const place = last ?? visiblePlaces(state.worldSeed, state.slot)[0]?.id;
  return place === undefined ? null : nearHere(state, place);
}

function leavableAt(state: PlayerState, place: string): readonly number[] {
  const full = enoughEnergyAt(state, BALANCE.energy.max);
  if (inOcean(place)) return [full];
  return visiblePlaces(state.worldSeed, state.slot).map((entry) =>
    Math.max(state.placeReadyAt[entry.id] ?? 0, full),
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

export function resumedAfter(step: Step): Step {
  if (!stillAwaited(step.state, step.state.now)) return step;
  const again = resumeHarvest(step.state);
  if (again.events.length === 0) return step;
  return { state: again.state, events: [...step.events, ...again.events] };
}

export function harvestResumesAt(state: PlayerState): number {
  if (state.autoNext === null || onHold(state)) return NEVER;
  const retry = (Math.floor(state.now / RETRY_MS) + 1) * RETRY_MS;
  const times = leavableAt(state, state.autoNext).map((at) => (at > state.now ? at : retry));
  const next = Math.min(...times, NEVER);
  return stillAwaited(state, next) ? next : NEVER;
}
