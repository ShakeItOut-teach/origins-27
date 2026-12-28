import { BALANCE } from "@o27/data";
import type { PlayerState } from "./types";

export interface Energy {
  readonly energy: number;
  readonly energyAt: number;
}

export function energyAt(state: PlayerState, now: number): Energy {
  const { max, regenSeconds } = BALANCE.energy;
  const regenMs = regenSeconds * 1000;
  if (state.energy >= max) return { energy: state.energy, energyAt: now };
  const gained = Math.floor(Math.max(0, now - state.energyAt) / regenMs);
  if (state.energy + gained >= max) return { energy: max, energyAt: now };
  return { energy: state.energy + gained, energyAt: state.energyAt + gained * regenMs };
}

export function refundedEnergy(energy: number, cost: number): number {
  return Math.max(energy, Math.min(BALANCE.energy.max, energy + cost));
}
