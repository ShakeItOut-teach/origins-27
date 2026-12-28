import { BALANCE } from "@o27/data";
import type { PlayerState } from "./types";

export interface Energy {
  readonly energy: number;
  readonly energyAt: number;
}

const FULL = BALANCE.energy.max;
const FIRST_HOUR_MS = BALANCE.energy.firstRefillSeconds * 1000;

const COSTLIEST_SORTIE = Math.max(
  ...[...BALANCE.expedition.bands, ...BALANCE.hunt.bands].map((band) => band.energy),
  BALANCE.ocean.deposit.energy,
  BALANCE.rivals.raid.energy,
  BALANCE.predators.energy,
  BALANCE.events.leviathan.energy,
);

export function firstHourFrom(birth: number): number {
  return birth + FIRST_HOUR_MS;
}

export function readEnergy(saved: readonly [number, number] | null, now: number): Energy {
  if (saved === null) return { energy: FULL, energyAt: now };
  const [energy, energyAt] = saved;
  return { energy, energyAt: Math.min(energyAt, firstHourFrom(now)) };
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

export function energyAt(state: PlayerState, now: number): Energy {
  if (state.energyAt > now) return { energy: refilled(state.energy), energyAt: state.energyAt };
  const regenMs = BALANCE.energy.regenSeconds * 1000;
  if (state.energy >= FULL) return { energy: state.energy, energyAt: now };
  const gained = Math.floor((now - state.energyAt) / regenMs);
  if (state.energy + gained >= FULL) return { energy: FULL, energyAt: now };
  return { energy: state.energy + gained, energyAt: state.energyAt + gained * regenMs };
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
