/**
 * Ce que montrent les écrans de l'arrivée (ADR 0147) : les paliers de la descente, la profondeur,
 * l'objectif en icônes et en chiffres. Chargé avec eux seulement (règle F-15). Aucune règle de jeu :
 * on lit les données.
 */
import { BALANCE, SEASON_DAYS, zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import type { ColorToken } from "./browserBar";
import { line } from "./facts";
import type { Fact, LegendWords } from "./facts";
import { fillText, formatCount, formatDepth, translate } from "./text";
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

/** L'eau d'une zone, par son jeton : `--cut-water-0` au fond, la terre ferme tout en haut. */
export function waterToken(zone: number): ColorToken {
  return `--cut-water-${String(zone)}`;
}

/**
 * La barre du navigateur pendant l'arrivée : l'eau qui est en haut de l'écran. L'objectif est sur
 * la terre ferme, la naissance tout au fond ; la descente la donne elle-même, palier par palier.
 */
export function sceneBar(scene: ArrivalScene): ColorToken | null {
  const stops = descentStops();
  const stop = scene === "apex" ? stops[0] : scene === "birth" ? stops.at(-1) : undefined;
  return stop === undefined ? null : waterToken(stop.zone);
}

/** La profondeur d'un palier, écrite : « 0 m » à la surface, « −6 000 m » au fond. */
export function depthText(lang: Lang, depth: number): string {
  if (depth === 0) return translate(lang, "arrival.surface");
  return fillText(translate(lang, "arrival.depth"), { n: formatDepth(depth, lang) });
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
