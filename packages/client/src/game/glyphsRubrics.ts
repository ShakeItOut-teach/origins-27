/**
 * Les gravures des rubriques encore dessinées par `Glyph` (ADR 0089) : le compagnon, les rivaux
 * et la défense, qu'emploient la marque d'un rival, sa garde, l'armée du concours et les
 * caractéristiques des troupes. Les onglets et les boutons du haut sont au trait
 * (`ui/LineIcon.tsx`, ADR 0138). Grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, spokes, stroke } from "./engrave";

/** Les rubriques dont la gravure se dessine encore. */
export const ENGRAVED_RUBRICS = ["companion", "rivals", "defense"] as const;
export type EngravedRubric = (typeof ENGRAVED_RUBRICS)[number];

export const RUBRIC_GLYPHS: Readonly<Record<EngravedRubric, readonly Layer[]>> = {
  // Le compagnon : une bête apprivoisée, et le cœur qui vous lie.
  companion: [
    body("M5 29c6-8 18-10 28-4l8-6-2 10 2 10-8-6c-10 6-22 4-28-4z", {
      box: [5, 19, 41, 39],
      wash: "verdigris",
      hatch: { from: 60, cross: 72 },
      stipple: 2,
    }),
    dot(12.6, 27.6, 1.4),
    stroke("M5.6 29.6c1.6.4 3 .4 4.4 0", 1.2),
    stroke("M20 22.6c1.6 4.4 1.6 8.8 0 13.2", 1.1),
    stroke("M20 21.6c3.4-1.6 6.6-1.2 9 .4", 1.3, { dash: "1.6 1.2" }),
    body("M24 16c-4-3-7-5-7-8a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 3-3 5-7 8z", {
      wash: "madder",
      hatch: { from: 34 },
      line: 1.7,
    }),
  ],

  // Les rivaux à viser : la mire graduée sur l'ennemi.
  rivals: [
    body(`${circle(24, 24, 17)}${circle(24, 24, 11.6)}`, {
      holed: true,
      wash: "madder",
      hatch: { from: 52, cross: 66 },
    }),
    stroke(spokes([24, 24], 15, 17, 15), 0.9),
    stroke(spokes([24, 24], 11.6, 17, 90, 45), 1.4),
    stroke("M24 1.6v11M24 35.4v11M1.6 24h11M35.4 24h11", 1.7),
    body("M24 17.4l5.4 6.6-5.4 6.6-5.4-6.6z", {
      wash: "madder",
      hatch: { from: 46, cross: 52 },
      line: 1.8,
    }),
  ],

  // La défense : le bouclier, la cellule au centre.
  defense: [
    body(
      "M24 3.6c5.4 3.6 11 4.6 16.6 4.6v12.2c0 11-6.6 17.8-16.6 22.2-10-4.4-16.6-11.2-16.6-22.2V8.2C13 8.2 18.6 7.2 24 3.6z",
      { wash: "prussian", hatch: { from: 48, cross: 64 } },
    ),
    stroke(
      "M24 8.2c4.4 2.8 9 3.8 13.2 3.9v8.6c0 9-5.2 14.6-13.2 18.4-8-3.8-13.2-9.4-13.2-18.4v-8.6C15 12 19.6 11 24 8.2z",
      1,
    ),
    body(circle(24, 22, 5.8), {
      box: [18.2, 16.2, 29.8, 27.8],
      wash: "verdigris",
      stipple: 4,
      line: 1.8,
    }),
    dot(24, 22, 1.8),
  ],
};
