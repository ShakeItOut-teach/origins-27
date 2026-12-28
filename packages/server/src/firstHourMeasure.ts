import { firstHourEnd, inFirstHour } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { FIRST_HOUR_STAY_MINUTES } from "@o27/data";
import type { FirstHourGesture } from "@o27/data";

type Counted = Readonly<Partial<Record<FirstHourGesture, number>>>;

export function refillMeasure(before: PlayerState, after: PlayerState): Counted {
  const left = after.sorties.length > before.sorties.length;
  return inFirstHour(before) && left && after.energy > before.energy ? { hourRefill: 1 } : {};
}

export function firstHourMeasure(before: PlayerState, after: PlayerState): Counted {
  const late = after.now - firstHourEnd(before);
  if (late < 0) return {};
  return late <= FIRST_HOUR_STAY_MINUTES * 60_000 ? { hourStayed: 1 } : { hourLater: 1 };
}
