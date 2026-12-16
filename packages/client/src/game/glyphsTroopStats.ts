/**
 * Les signes gravés du Centrosome (ADR 0131 ; charte § 7, G-01, G-04, G-07) : ce qu'une cellule
 * fille vaut se lit par des signes et des chiffres, sans mots. Trois dessins neufs, chacun pour ce
 * qu'il dit : l'attaque (la pointe qui perce la membrane), le temps de naître (la montre), le
 * nombre qu'on en a (la couvée). La défense reprend l'écu de la rubrique Défense, le même que
 * la garde des rivaux (ADR 0121) ; une cellule fermée, le cadenas gravé des écrans (G-07).
 * Les formes sont sur une grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, spokes, stroke } from "./engrave";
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

  // Le temps de naître : la montre de poche, sa couronne, son cadran et ses deux aiguilles.
  birth: [
    stroke("M24 12V7.6", 3),
    stroke(circle(24, 5, 2.6), 1.6),
    body(circle(24, 28, 15.4), { wash: "soft", hatch: { from: 58, cross: 70 } }),
    stroke(circle(24, 28, 11.6), 1, { fill: "paper" }),
    stroke(spokes([24, 28], 9.4, 11.6, 30), 1.1),
    stroke("M24 28V19.4M24 28l6 3.6", 2),
    dot(24, 28, 1.6),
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
  birth: { name: "stat-birth", layers: TROOP_STAT_GLYPHS.birth },
  owned: { name: "stat-owned", layers: TROOP_STAT_GLYPHS.owned },
  defense: rubricGlyph("defense", false),
  lock: { name: "screen-lock", layers: SCREEN_GLYPHS.lock },
};
