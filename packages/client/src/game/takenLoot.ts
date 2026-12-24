import { chestGains } from "./chestGains";
import type { ChestLoot } from "./chestLoot";
import { factIcons, legendOf } from "./facts";
import type { Fact, LegendEntry } from "./facts";
import { takenFact } from "./heroFacts";
import type { Lang } from "./text";

export function takenFacts(lang: Lang, loot: ChestLoot): Fact[] {
  return [takenFact(lang), ...chestGains(lang, loot).map(({ fact }) => fact)];
}

export function takenLegend(lang: Lang, loot: ChestLoot | null): LegendEntry[] {
  return loot === null ? [] : legendOf(lang, factIcons(takenFacts(lang, loot)));
}
