import type { Layer } from "./engrave";
import { body, circle, dot, stroke } from "./engrave";
import { rubricGlyph } from "./glyphs";
import { SCREEN_GLYPHS } from "./glyphsScreen";

export const TROOP_STAT_GLYPHS = {
  // L'attaque : une pointe lancée qui perce la membrane, et l'éclat du choc.
  attack: [
    stroke("M24 5Q40 8 43 24", 2.4),
    stroke("M27 10Q36 13 38.6 22", 1, { dash: "1.6 1.4" }),
    stroke("M21 27L6 42", 3),
    body("M37 11L31.6 24.8L21 27L23.2 16.4z", {
      box: [21, 11, 37, 27],
      wash: "madder",
      hatch: { from: 46, cross: 54 },
    }),
    stroke("M41 5.4l2.4-2.6M44.6 9.6l2.8-1", 1.2),
  ],

  // Le nombre qu'on en a : la couvée, trois cellules filles serrées, chacune son noyau.
  owned: [
    body(circle(15, 31, 9.4), { wash: "soft", hatch: { from: 44, cross: 54 } }),
    body(circle(33, 31, 9.4), { wash: "soft", hatch: { from: 62, cross: 72 } }),
    body(circle(24, 15.4, 9.4), { wash: "verdigris", hatch: { from: 38, cross: 48 } }),
    dot(15, 31, 2.2),
    dot(33, 31, 2.2),
    dot(24, 15.4, 2.2),
  ],
} as const satisfies Readonly<Record<string, readonly Layer[]>>;

export type StatGlyphName = keyof typeof TROOP_STAT_GLYPHS | "defense" | "lock";

/** Chaque signe du Centrosome : son nom de gravure et ses formes. */
export const STAT_GLYPHS: Readonly<
  Record<StatGlyphName, { readonly name: string; readonly layers: readonly Layer[] }>
> = {
  attack: { name: "stat-attack", layers: TROOP_STAT_GLYPHS.attack },
  owned: { name: "stat-owned", layers: TROOP_STAT_GLYPHS.owned },
  defense: rubricGlyph("defense"),
  lock: { name: "screen-lock", layers: SCREEN_GLYPHS.lock },
};
