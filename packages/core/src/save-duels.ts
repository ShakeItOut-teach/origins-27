import { RESOURCE_IDS } from "@o27/data";
import { noDuels } from "./duels";
import { isCount, isRecord, readCounts } from "./save-guards";
import { sortedByKey } from "./save-parts";
import type { Duels } from "./types";

export function writeDuels(duels: Duels): Partial<Duels> {
  const { sugar, bricks, proteins } = duels.lost;
  const guarded = sortedByKey(duels.guarded);
  return {
    day: duels.day,
    targets: sortedByKey(duels.targets),
    ...(Object.keys(guarded).length === 0 ? {} : { guarded }),
    week: duels.week,
    lost: { sugar, bricks, proteins },
  };
}

function readSlots(value: unknown): Readonly<Record<string, number>> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(([slot, count]) =>
      /^\d{1,4}$/.test(slot) && isCount(count) ? [[slot, count] as const] : [],
    ),
  );
}

export function readDuels(value: unknown): Duels {
  if (!isRecord(value) || !isCount(value.day) || !isCount(value.week)) return noDuels();
  return {
    day: value.day,
    targets: readSlots(value.targets),
    guarded: readSlots(value.guarded),
    week: value.week,
    lost: readCounts(RESOURCE_IDS, value.lost),
  };
}
