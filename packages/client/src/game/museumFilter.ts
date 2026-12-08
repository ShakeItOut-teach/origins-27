/**
 * Le filtre du Muséum (QV-17, ADR 0082) : les planches d'une saison, et celles d'un stade
 * atteint, sorties des eaux ou restées dans l'eau.
 */
import type { MuseumPlate } from "@o27/core";

export const MUSEUM_STAGES = ["all", "land", "water"] as const;
export type MuseumStage = (typeof MUSEUM_STAGES)[number];

export interface MuseumFilter {
  /** Le début d'une saison, ou `null` pour toutes. */
  readonly season: number | null;
  readonly stage: MuseumStage;
}

export const NO_FILTER: MuseumFilter = { season: null, stage: "all" };

/** Les saisons des planches, de la plus récente à la plus ancienne, sans doublon. */
export function plateSeasons(plates: readonly MuseumPlate[]): number[] {
  return [...new Set(plates.map((plate) => plate.season))].sort((one, other) => other - one);
}

/** Les planches qui répondent au filtre. */
export function filterPlates(
  plates: readonly MuseumPlate[],
  filter: MuseumFilter,
): readonly MuseumPlate[] {
  return plates.filter(
    (plate) =>
      (filter.season === null || plate.season === filter.season) &&
      (filter.stage === "all" || (filter.stage === "land") === (plate.lineage !== "")),
  );
}

/** Le nom court d'une saison : le mois et l'année de son début (« janvier 2027 »). */
export function seasonLabel(season: number, lang: "fr" | "en", timeZone?: string): string {
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(season);
}
