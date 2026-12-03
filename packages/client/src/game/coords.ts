/**
 * Les coordonnées d'une case de l'océan, comme sur une carte marine : est-ouest, puis nord-sud,
 * à partir du centre de la terre ferme. Le nord est en haut de la carte : une case plus haute à
 * l'écran a un `y` plus petit. Ceci n'est que de l'affichage.
 */
import { depthAt, oceanRadius } from "@o27/core";
import { zoneNameKey } from "@o27/data";
import { formatDepth, translate } from "./text";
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
  return translate(lang, key).replace("{n}", String(Math.abs(rounded)));
}

/** Les coordonnées d'une case : « 12 E · 40 N ». */
export function formatCoords(lang: Lang, spot: Spot): string {
  return translate(lang, "coords.pair")
    .replace("{x}", axisLabel(lang, "x", spot.x))
    .replace("{y}", axisLabel(lang, "y", spot.y));
}

/** La zone, la profondeur et les coordonnées d'un lieu, sur une ligne. */
export function placeLine(lang: Lang, spot: Spot, zone: number): string {
  const depth = translate(lang, "label.depth").replace(
    "{n}",
    formatDepth(depthAt(spot.x, spot.y), lang),
  );
  return `${translate(lang, zoneNameKey(zone))} · ${depth} · ${formatCoords(lang, spot)}`;
}

/** Au plus : deux nombres de quatre chiffres, leurs lettres et de quoi les séparer. */
const MAX_LENGTH = 40;
const PART = /(-?\d{1,4})\s*([a-z]?)/g;
const EAST_WEST: Readonly<Record<string, number>> = { "": 1, e: 1, o: -1, w: -1 };
const NORTH_SOUTH: Readonly<Record<string, number>> = { "": -1, n: -1, s: 1 };

/**
 * Relit des coordonnées écrites par le joueur : « 12 E · 40 N », « 7 O 3 S », « 12 40 »… Sans
 * lettre, l'est et le nord sont positifs. `null` si ce ne sont pas deux nombres dans l'océan.
 */
export function parseCoords(text: string): Spot | null {
  if (text.length > MAX_LENGTH) return null;
  const clean = text.toLowerCase();
  const parts = [...clean.matchAll(PART)];
  if (parts.length !== 2) return null;
  // Rien d'autre que des séparateurs entre et autour des deux nombres.
  if (clean.replace(PART, "").replace(/[\s,;·:/]/g, "") !== "") return null;
  const [first, second] = parts;
  if (first === undefined || second === undefined) return null;
  const xSign = EAST_WEST[first[2] ?? ""];
  const ySign = NORTH_SOUTH[second[2] ?? ""];
  if (xSign === undefined || ySign === undefined) return null;
  const x = xSign * Number(first[1]);
  const y = ySign * Number(second[1]);
  const radius = oceanRadius();
  if (Math.abs(x) > radius || Math.abs(y) > radius) return null;
  return { x: x === 0 ? 0 : x, y: y === 0 ? 0 : y };
}
