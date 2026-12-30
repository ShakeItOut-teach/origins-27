import { BALANCE } from "./balance";

export function energyShown(parts: number): number {
  return parts / BALANCE.energy.perPoint;
}
