/**
 * Ce que montrent les écrans de l'arrivée (ADR 0147) : les paliers de la descente, la profondeur,
 * l'eau de chaque écran. Chargé avec eux seulement (règle F-15). Aucune règle de jeu :
 * on lit les données.
 */
import { BALANCE, zoneNameKey } from "@o27/data";
import type { TextKey } from "@o27/data";
import { fillText, formatDepth, translate } from "./text";
import type { Lang } from "./text";
import { waterToken } from "./tokens";
import type { ColorToken } from "./tokens";

export const ARRIVAL_SCENES = ["film", "descent", "birth"] as const;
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

export function sceneBar(scene: ArrivalScene): ColorToken | null {
  const stop = scene === "descent" ? undefined : descentStops().at(-1);
  return stop === undefined ? null : waterToken(stop.zone);
}

/** Où en est la descente : l'eau glisse vers le palier `at` ; `landed`, le dernier atteint, se lit. */
export interface DescentSlide {
  readonly at: number;
  readonly landed: number;
}

/**
 * La fin d'un glissement : le palier atteint se lit (son nom, sa profondeur, la barre du
 * navigateur), et l'eau repart vers le suivant ; `null` quand le fond est atteint.
 */
export function slideEnded(slide: DescentSlide, count: number): DescentSlide | null {
  return slide.at < count - 1 ? { at: slide.at + 1, landed: slide.at } : null;
}

/** La profondeur d'un palier, écrite : « 0 m » à la surface, « −6 000 m » au fond. */
export function depthText(lang: Lang, depth: number): string {
  if (depth === 0) return translate(lang, "arrival.surface");
  return fillText(translate(lang, "arrival.depth"), { n: formatDepth(depth, lang) });
}
