/**
 * La légende du « ? » de la prévision d'un combat (G-60, ADR 0143 point 13) : les icônes de la
 * prévision, nommées avec les mots de la carte (ICON_NAMES), seulement celles que le palier montre
 * (F-03). Le « ? » est dans la fiche même : celui de la carte reste sous son voile.
 */
import { ICON_NAMES, namesAt } from "./cutIcons";
import { line } from "./facts";
import type { FactLine, LegendEntry } from "./facts";
import { translate } from "./text";
import type { Lang } from "./text";

/** Les icônes que la prévision peut montrer : verdict, barres, bulle, boutons ronds. */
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
  "add",
] as const satisfies readonly FactLine[];

const isForecastIcon = (icon: string): icon is (typeof FORECAST_LEGEND_ICONS)[number] =>
  (FORECAST_LEGEND_ICONS as readonly string[]).includes(icon);

export function forecastLegend(lang: Lang, tier: number): LegendEntry[] {
  return namesAt(ICON_NAMES, tier).flatMap((entry) =>
    isForecastIcon(entry.icon)
      ? [{ id: entry.icon, icon: line(entry.icon), text: translate(lang, entry.name) }]
      : [],
  );
}
