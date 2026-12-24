/**
 * Les coordonnées d'une case de l'océan, comme sur une carte marine : est-ouest, puis nord-sud,
 * à partir du centre de la terre ferme. Le nord est en haut de la carte : une case plus haute à
 * l'écran a un `y` plus petit. Ceci n'est que de l'affichage.
 */
import { depthAt, oceanRadius } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import { fillText, formatDepth, translate } from "./text";
import type { Lang } from "./text";

export interface Spot {
  readonly x: number;
  readonly y: number;
}

/** Un nombre de cases et sa direction sur un axe : « 20 E », « 40 N »… */
export function axisLabel(lang: Lang, axis: "x" | "y", value: number): string {
  const rounded = Math.round(value);
  const key =
    axis === "x"
      ? rounded < 0
        ? "coords.west"
        : "coords.east"
      : rounded > 0
        ? "coords.south"
        : "coords.north";
  return fillText(translate(lang, key), { n: String(Math.abs(rounded)) });
}

/** Les coordonnées d'une case : « 12 E · 40 N ». */
export function formatCoords(lang: Lang, spot: Spot): string {
  return fillText(translate(lang, "coords.pair"), {
    x: axisLabel(lang, "x", spot.x),
    y: axisLabel(lang, "y", spot.y),
  });
}

/** La zone, la profondeur et les coordonnées d'un lieu, sur une ligne. */
export function placeLine(lang: Lang, spot: Spot, zone: number): string {
  const depth = fillText(translate(lang, "label.depth"), {
    n: formatDepth(depthAt(spot.x, spot.y), lang),
  });
  return fillText(translate(lang, "cut.placeLine"), {
    z: translate(lang, zoneNameKey(zone)),
    d: depth,
    c: formatCoords(lang, spot),
  });
}

export const placeWords = (lang: Lang, spot: Spot, zone: number): readonly string[] =>
  placeLine(lang, spot, zone).split(translate(lang, "cut.listSep"));

/** Au plus : deux nombres de quatre chiffres, leurs lettres et de quoi les séparer. */
export const MAX_LENGTH = 40;
const PART = /(-?\d{1,4})\s*([a-z]?)/g;
const EAST_WEST: Readonly<Record<string, number>> = { "": 1, e: 1, o: -1, w: -1 };
const NORTH_SOUTH: Readonly<Record<string, number>> = { "": -1, n: -1, s: 1 };

/** Ce que donne la lecture du champ : une case, ou ce qui manque pour en faire une. */
export type CoordsReading =
  { readonly spot: Spot } | { readonly problem: "unreadable" | "outside" };

const UNREADABLE = { problem: "unreadable" } as const;

/**
 * Relit des coordonnées écrites par le joueur : « 12 E · 40 N », « 7 O 3 S », « 12 40 »… Sans
 * lettre, l'est et le nord sont positifs.
 */
export function readCoords(text: string): CoordsReading {
  if (text.length > MAX_LENGTH) return UNREADABLE;
  const clean = text.toLowerCase();
  const parts = [...clean.matchAll(PART)];
  if (parts.length !== 2) return UNREADABLE;
  // Rien d'autre que des séparateurs entre et autour des deux nombres.
  if (clean.replace(PART, "").replace(/[\s,;·:/]/g, "") !== "") return UNREADABLE;
  const [first, second] = parts;
  if (first === undefined || second === undefined) return UNREADABLE;
  const xSign = EAST_WEST[first[2] ?? ""];
  const ySign = NORTH_SOUTH[second[2] ?? ""];
  if (xSign === undefined || ySign === undefined) return UNREADABLE;
  const x = xSign * Number(first[1]);
  const y = ySign * Number(second[1]);
  const radius = oceanRadius();
  if (Math.abs(x) > radius || Math.abs(y) > radius) return { problem: "outside" };
  return { spot: { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y } };
}

/** Ce que le refus dit au joueur : il dit toujours ce qui manque. */
export function coordsRefusal(lang: Lang, problem: "unreadable" | "outside"): string {
  return problem === "outside"
    ? fillText(translate(lang, "state.coordsOutside"), { n: String(oceanRadius()) })
    : translate(lang, "state.badCoords");
}

/** À l'écran, sous l'alerte : l'exemple à recopier, ou les distances permises (ADR 0143). */
export function coordsHint(lang: Lang, problem: "unreadable" | "outside"): string {
  return problem === "outside"
    ? fillText(translate(lang, "label.guardSpan"), { a: 0, b: oceanRadius() })
    : translate(lang, "cut.coordsExample");
}
