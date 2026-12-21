/**
 * La gravure du bouton de l'alliance (ADR 0089), la seule qui reste de ce fichier : les onglets
 * sont au trait (`ui/LineIcon.tsx`, ADR 0138). La forme est sur une grille de 48 points ; la
 * gravure (ombre, lavis, hachures, pointillé) est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, stroke } from "./engrave";

/** L'alliance : la bannière sur sa hampe, deux cellules qui se tiennent. Un bouton de Plus. */
export const ALLIANCE_GLYPH: readonly Layer[] = [
  stroke("M8.6 45V5.4", 2.4),
  dot(8.6, 3.8, 1.8),
  stroke("M5 45h7.4", 1.8),
  body("M9.6 7c6-2.4 12 2 18 0s8-1.2 11-.2l-4.4 6.8 4.4 6.8c-3-1-5-.8-11 .2s-12-2.4-18 0z", {
    wash: "prussian",
    hatch: { from: 48, cross: 58 },
  }),
  stroke("M27.6 7.2c-.6 4.2-.6 9.2 0 13.4", 0.9),
  body(circle(18.6, 13.4, 3.2), { line: 1.3 }),
  dot(18.6, 13.4, 1.1),
  body(circle(23, 36, 6.6), {
    box: [16.4, 29.4, 29.6, 42.6],
    wash: "prussian",
    hatch: { from: 62, cross: 70 },
    stipple: 3.4,
  }),
  body(circle(36, 36, 6.6), {
    box: [29.4, 29.4, 42.6, 42.6],
    wash: "prussian",
    hatch: { from: 75, cross: 82 },
    stipple: 3.4,
  }),
  dot(23, 36, 1.7),
  dot(36, 36, 1.7),
  stroke("M28.4 33.8c.9-.7 2.3-.7 3.2 0M28.4 38.2c.9.7 2.3.7 3.2 0", 1.5),
];
