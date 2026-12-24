import { ICON_NAMES, namesAt } from "./cutIcons";
import { factIcons, legendOf, line } from "./facts";
import type { Fact, FactLine, LegendEntry } from "./facts";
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

export type SendSign = (typeof FORECAST_LEGEND_ICONS)[number] | "double";

export const FIGHT_SIGNS: readonly SendSign[] = [
  "won",
  "beaten",
  "cells",
  "attack",
  "defense",
  "strike",
  "fit",
];

export function forecastLegend(
  lang: Lang,
  tier: number,
  signs: readonly SendSign[],
): LegendEntry[] {
  const isShown = (icon: string): icon is (typeof FORECAST_LEGEND_ICONS)[number] =>
    (signs as readonly string[]).includes(icon);
  const icons = namesAt(ICON_NAMES, tier).flatMap((entry) =>
    isShown(entry.icon)
      ? [{ id: entry.icon, icon: line(entry.icon), text: translate(lang, entry.name) }]
      : [],
  );
  if (!signs.includes("double")) return icons;
  const double = {
    id: "double",
    icon: null,
    mark: fillText(translate(lang, "cut.times"), { n: "2" }),
    look: "party-counter",
    text: translate(lang, "cut.fore.double"),
  };
  return [...icons, double];
}

export function sendLegend(
  lang: Lang,
  tier: number,
  facts: readonly (FactLine | "level")[],
  signs: readonly SendSign[],
  report: readonly Fact[] = [],
): LegendEntry[] {
  const party = signs.includes("cells") ? (["cells"] as const) : [];
  const seen = factIcons(report);
  const counted = seen.some(
    (icon) => icon !== "level" && icon.kind === "line" && icon.name === "cells",
  );
  const icons = [...facts, ...party].map((one) => (one === "level" ? one : line(one)));
  const words = {
    loot: "label.loot",
    cells: counted ? "legend.cells" : "label.party",
  } as const;
  const shown = legendOf(lang, [...icons, ...seen], undefined, words);
  const known = new Set(shown.map((entry) => entry.id));
  return [...shown, ...forecastLegend(lang, tier, signs).filter((entry) => !known.has(entry.id))];
}
