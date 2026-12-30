import { energyShown } from "@o27/data";
import { localeOf } from "./text";
import type { Lang } from "./text";

export function formatEnergy(parts: number, lang: Lang): string {
  return energyShown(parts).toLocaleString(localeOf(lang), { maximumFractionDigits: 1 });
}
