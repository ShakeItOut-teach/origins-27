import { bornEnergy, hourFromFormer, hourWithin } from "./energy";
import type { Energy } from "./energy";
import { isCount, isRecord } from "./save-guards";
import type { FirstHour, PlayerState } from "./types";

type Hour = Pick<PlayerState, "firstHour">;

export function writeEnergy(state: PlayerState): Energy & { firstHour?: FirstHour } {
  const { energy, energyAt, firstHour } = state;
  if (firstHour === null) return { energy, energyAt };
  return {
    ...{ energy, energyAt },
    firstHour: { leftMs: firstHour.leftMs, endsBy: firstHour.endsBy },
  };
}

function readFirstHour(value: unknown): FirstHour | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value) || !isCount(value.leftMs) || !isCount(value.endsBy))
    throw new TypeError("sauvegarde invalide : première heure");
  return { leftMs: value.leftMs, endsBy: value.endsBy };
}

export function readEnergy(
  saved: readonly [number, number] | null,
  hour: unknown,
  now: number,
): Energy & Hour {
  if (saved === null) return { energy: bornEnergy(now).energy, energyAt: now, firstHour: null };
  const [energy, energyAt] = saved;
  const firstHour = readFirstHour(hour);
  const former = { energy, energyAt, firstHour: null };
  if (firstHour !== null) return { energy, ...hourWithin({ energyAt, firstHour }, now) };
  return energyAt > now ? { ...former, ...hourFromFormer(energyAt, now) } : former;
}
