/**
 * Ce que montrent les écrans de l'arrivée (ADR 0147) : les paliers de la descente, la profondeur,
 * l'objectif en icônes et en chiffres. Chargé avec eux seulement (règle F-15). Aucune règle de jeu :
 * on lit les données.
 */
import { BALANCE, SEASON_DAYS, zoneNameKey } from "@o27/data";
import type { ArrivalPace, TextKey } from "@o27/data";
import { line } from "./facts";
import type { Fact, LegendWords } from "./facts";
import { fillText } from "./researchTree";
import { formatCount, translate } from "./text";
import type { Lang } from "./text";

/** Les trois écrans de l'arrivée : l'objectif devant l'APEX, la descente, la naissance. */
export const ARRIVAL_SCENES = ["apex", "descent", "birth"] as const;
export type ArrivalScene = (typeof ARRIVAL_SCENES)[number];

/** Un palier de la descente : une zone, sa profondeur en mètres, son nom. */
export interface DescentStop {
  readonly zone: number;
  readonly depth: number;
  readonly name: TextKey;
}

/**
 * Les paliers de la descente (G-29 : la profondeur se dit par paliers), de la terre ferme, où est
 * l'APEX, jusqu'à la zone où naît la cellule, la plus profonde. Les profondeurs viennent de
 * l'équilibrage de l'océan.
 */
export function descentStops(): DescentStop[] {
  const zones = BALANCE.ocean.zones;
  const land: DescentStop = {
    zone: zones.length,
    depth: BALANCE.ocean.shoreDepth,
    name: zoneNameKey(zones.length),
  };
  const water = zones
    .map((zone, index) => ({ zone: index, depth: zone.depth, name: zoneNameKey(index) }))
    .reverse();
  return [land, ...water];
}

/** La profondeur d'un palier, écrite : « 0 m » à la surface, « −6 000 m » au fond. */
export function depthText(lang: Lang, depth: number): string {
  if (depth === 0) return translate(lang, "arrival.surface");
  return fillText(translate(lang, "arrival.depth"), { n: formatCount(depth, lang) });
}

/** La profondeur où naît la cellule : le dernier palier de la descente. */
export function birthDepth(): number {
  return descentStops().at(-1)?.depth ?? 0;
}

/**
 * L'objectif en icônes et en chiffres (G-60) : le niveau de tous les organites pour sortir de
 * l'eau, et les jours de la saison. La phrase entière reste pour les lecteurs d'écran.
 */
export function goalFacts(lang: Lang): Fact[] {
  const t = (key: TextKey): string => translate(lang, key);
  const level = BALANCE.apex.allBuildingsLevel;
  return [
    {
      label: fillText(t("arrival.levelFact"), { n: level }),
      parts: [{ icon: line("levelUp") }, { level }],
    },
    {
      label: fillText(t("arrival.daysFact"), { n: SEASON_DAYS }),
      parts: [{ icon: line("time"), text: formatCount(SEASON_DAYS, lang) }],
    },
  ];
}

/** Les mots de la légende de l'objectif : le sens des icônes ne change pas (G-04). */
export const GOAL_WORDS: LegendWords = {
  levelUp: "arrival.legendLevel",
  time: "arrival.legendDays",
};

/** L'allure d'un pas d'écran (l'objectif, la naissance) : moins de 5 s, jusqu'à 30 s, au-delà. */
export function screenPace(ms: number): ArrivalPace {
  if (ms < 5_000) return "Fast";
  return ms <= 30_000 ? "Slow" : "Late";
}
