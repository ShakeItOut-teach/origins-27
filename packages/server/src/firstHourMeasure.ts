import type { PlayerState } from "@o27/core";
import { FIRST_HOUR_AWAY_MINUTES } from "@o27/data";
import type { FirstHourGesture } from "@o27/data";
import { isRecord } from "./db";

type Counted = Readonly<Partial<Record<FirstHourGesture, number>>>;

export function refillMeasure(before: PlayerState, after: PlayerState): Counted {
  const left = after.sorties.length > before.sorties.length;
  const refilled = before.firstHour !== null && left && after.energy > before.energy;
  return refilled ? { hourRefill: 1 } : {};
}

export function cameBack(body: unknown): boolean {
  return isRecord(body) && body.retour === true;
}

export function firstHourMeasure(before: PlayerState, after: PlayerState, back: boolean): Counted {
  if (before.firstHour === null) return {};
  if (after.firstHour === null)
    return before.firstHour.leftMs === 0 ? { hourUsed: 1 } : { hourLost: 1 };
  const away = after.now - (before.presence?.at ?? after.now);
  return back && away > FIRST_HOUR_AWAY_MINUTES * 60_000 ? { hourBack: 1 } : {};
}
