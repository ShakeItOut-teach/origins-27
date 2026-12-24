import { CHEST_REWARDS } from "@o27/data";
import type { ChestLoot } from "./chestLoot";
import { legendOf, line } from "./facts";
import type { LegendEntry } from "./facts";
import type { Lang } from "./text";

export function lootIds(loot: ChestLoot): (typeof CHEST_REWARDS)[number][] {
  return CHEST_REWARDS.filter((id) => loot[id] > 0);
}

export function takenLegend(lang: Lang, loot: ChestLoot | null): LegendEntry[] {
  return loot === null ? [] : legendOf(lang, lootIds(loot).map(line));
}
