import { ICON_NAMES, namesAt } from "./cutIcons";
import { legendOf, line } from "./facts";
import type { FactLine, LegendEntry } from "./facts";
import { fillText, translate } from "./text";
import type { Lang } from "./text";

export const FORECAST_LEGEND_ICONS = [
  "won",
  "beaten",
  "maybe",
  "spy",
  "cells",
  "attack",
  "defense",
  "strike",
  "fit",
] as const satisfies readonly FactLine[];

const isForecastIcon = (icon: string): icon is (typeof FORECAST_LEGEND_ICONS)[number] =>
  (FORECAST_LEGEND_ICONS as readonly string[]).includes(icon);

export function forecastLegend(lang: Lang, tier: number): LegendEntry[] {
  const icons = namesAt(ICON_NAMES, tier).flatMap((entry) =>
    isForecastIcon(entry.icon)
      ? [{ id: entry.icon, icon: line(entry.icon), text: translate(lang, entry.name) }]
      : [],
  );
  const double = {
    id: "double",
    icon: null,
    mark: fillText(translate(lang, "cut.times"), { n: "2" }),
    text: translate(lang, "cut.fore.double"),
  };
  return [...icons, double];
}

export function sendLegend(
  lang: Lang,
  tier: number,
  facts: readonly FactLine[],
  fight: boolean,
): LegendEntry[] {
  const words = { cells: "label.party" } as const;
  const shown = legendOf(lang, [...facts, "cells" as const].map(line), undefined, words);
  if (!fight) return shown;
  const known = new Set(shown.map((entry) => entry.id));
  return [...shown, ...forecastLegend(lang, tier).filter((entry) => !known.has(entry.id))];
}
