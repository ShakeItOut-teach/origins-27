import { RESOURCE_IDS } from "@o27/data";
import { noDuels } from "./duels";
import { isCount, isRecord, readCounts } from "./save-guards";
import { sortedByKey } from "./save-parts";
import type { Duels } from "./types";

export function writeDuels({ day, targets, week, lost }: Duels): Duels {
  const { sugar, bricks, proteins } = lost;
  return { day, targets: sortedByKey(targets), week, lost: { sugar, bricks, proteins } };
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
    week: value.week,
    lost: readCounts(RESOURCE_IDS, value.lost),
  };
}
