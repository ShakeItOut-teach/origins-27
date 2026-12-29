import { BALANCE } from "@o27/data";
import type { FirstHour, PlayerState } from "./types";

export interface Energy {
  readonly energy: number;
  readonly energyAt: number;
}

const FULL = BALANCE.energy.max;
const FIRST_HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;
const PAUSE_MS = BALANCE.energy.firstRefillPauseSeconds * 1000;
const WITHIN_MS = BALANCE.energy.firstRefillWithinSeconds * 1000;

const COSTLIEST_SORTIE = Math.max(
  ...[...BALANCE.expedition.bands, ...BALANCE.hunt.bands].map((band) => band.energy),
  BALANCE.ocean.deposit.energy,
  BALANCE.rivals.raid.energy,
  BALANCE.predators.energy,
  BALANCE.events.leviathan.energy,
);

interface HourWindow {
  readonly energyAt: number;
  readonly firstHour: FirstHour;
}

function openWindow(now: number, total: number, endsBy: number): HourWindow | null {
  const window = Math.min(PAUSE_MS, total, endsBy - now);
  if (window <= 0) return null;
  return { energyAt: now + window, firstHour: { leftMs: total - window, endsBy } };
}

export function bornEnergy(now: number): Energy & Pick<PlayerState, "firstHour"> {
  const opened = openWindow(now, FIRST_HOUR_MS, now + WITHIN_MS);
  return { energy: FULL, energyAt: now, firstHour: null, ...opened };
}

export function hourFromFormer(energyAt: number, now: number): Partial<HourWindow> {
  const total = Math.min(energyAt - now, FIRST_HOUR_MS);
  return openWindow(now, total, now + total - FIRST_HOUR_MS + WITHIN_MS) ?? {};
}

export function hourWithin(kept: HourWindow, now: number): HourWindow {
  const endsBy = Math.min(kept.firstHour.endsBy, now + WITHIN_MS);
  const energyAt = Math.min(kept.energyAt, now + PAUSE_MS);
  const spare = FIRST_HOUR_MS - Math.max(0, energyAt - now);
  return { energyAt, firstHour: { leftMs: Math.min(kept.firstHour.leftMs, spare), endsBy } };
}

export function inFirstHour(state: Pick<PlayerState, "energyAt" | "now">): boolean {
  return state.energyAt > state.now;
}

export function firstHourEnd(state: PlayerState): number {
  return inFirstHour(state) ? state.energyAt : Number.POSITIVE_INFINITY;
}

function refilled(energy: number): number {
  return energy < COSTLIEST_SORTIE ? FULL : energy;
}

export function playerSeen(state: PlayerState): PlayerState {
  const { firstHour, now } = state;
  if (firstHour === null) return state;
  const total = firstHour.leftMs + Math.max(0, state.energyAt - now);
  const opened = openWindow(now, total, firstHour.endsBy);
  if (opened === null) return { ...state, firstHour: null };
  return { ...state, energy: refilled(state.energy), ...opened };
}

export function windowClosed(state: PlayerState): PlayerState {
  const { firstHour, energyAt: at } = state;
  const spent = firstHour?.leftMs === 0;
  return { ...state, ...filledEnergy(state, at), firstHour: spent ? null : firstHour };
}

export function energyAt(state: PlayerState, now: number): Energy {
  if (state.energyAt > now) return { energy: refilled(state.energy), energyAt: state.energyAt };
  const from = inFirstHour(state) ? filledEnergy(state, state.energyAt) : state;
  const regenMs = BALANCE.energy.regenSeconds * 1000;
  if (from.energy >= FULL) return { energy: from.energy, energyAt: now };
  const gained = Math.floor((now - from.energyAt) / regenMs);
  if (from.energy + gained >= FULL) return { energy: FULL, energyAt: now };
  return { energy: from.energy + gained, energyAt: from.energyAt + gained * regenMs };
}

export function keptEnergy(state: PlayerState, at: number): number {
  return at < state.energyAt ? 0 : BALANCE.energy.autoKept;
}

export function enoughEnergyAt(state: PlayerState, needed: number): number {
  const missing = needed - state.energy;
  if (missing <= 0) return state.now;
  return state.energyAt + missing * BALANCE.energy.regenSeconds * 1000;
}

export function filledEnergy(state: PlayerState, at: number): Energy {
  return { energy: Math.max(state.energy, FULL), energyAt: Math.max(state.energyAt, at) };
}

export function spentEnergy(state: PlayerState, cost: number): number {
  const left = state.energy - cost;
  return inFirstHour(state) ? refilled(left) : left;
}

export function refundedEnergy(energy: number, cost: number): number {
  return Math.max(energy, Math.min(FULL, energy + cost));
}
