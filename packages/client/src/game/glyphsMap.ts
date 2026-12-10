/**
 * Les icônes gravées des boutons de la goutte et de l'océan (ADR 0090) : elles remplacent
 * « Voir l'océan », « Vue proche », « Remonter », « Événements », « Aller à… », « Calques » et
 * « Récolte auto ». Grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, spokes, star, stroke } from "./engrave";
import { OCEAN_GLYPH, RUBRIC_GLYPHS_A } from "./glyphsRubricsA";

export type MapGlyph = "world" | "back" | "migrate" | "events" | "goTo" | "layers" | "autoHarvest";

/** Une feuille de calque, vue de biais : un losange aplati dont le haut est à `y`. */
const sheet = (y: number): string => `M24 ${String(y)}l19 8.4-19 8.4-19-8.4z`;

export const MAP_GLYPHS: Readonly<Record<MapGlyph, readonly Layer[]>> = {
  // Voir l'océan, depuis la goutte : le dessin de la rubrique « Océan ».
  world: OCEAN_GLYPH,

  // Vue proche, depuis l'océan : on retourne à la goutte, le dessin de sa rubrique.
  back: RUBRIC_GLYPHS_A.chart,

  // Remonter : la cellule quitte l'eau sombre du fond, la flèche vers l'eau plus claire.
  migrate: [
    stroke("M4 21c4-2.2 8-2.2 12 0s8 2.2 12 0 8-2.2 12 0 4 1.8 4 1.8", 1, { dash: "1.4 2" }),
    body("M4 30c4-2.6 8-2.6 12 0s8 2.6 12 0 8-2.6 12 0 4 2 4 2V44H4z", {
      wash: "prussian",
      hatch: { from: 50, cross: 66 },
    }),
    body(circle(24, 35, 6.4), {
      box: [17.6, 28.6, 30.4, 41.4],
      wash: "verdigris",
      stipple: 3.4,
      line: 1.9,
    }),
    dot(24, 35, 1.8),
    stroke(`${circle(14, 25, 1.2)}${circle(33.6, 23.4, 1)}`, 1),
    body("M24 3l9.4 10.4h-5.6v9.4h-7.6v-9.4h-5.6z", {
      wash: "gamboge",
      hatch: { from: 34, cross: 44 },
      line: 2,
    }),
  ],

  // Les événements de l'océan : la source chaude de la rubrique « Événements ».
  events: RUBRIC_GLYPHS_A.events,

  // Aller à… : la boussole graduée, et l'épingle plantée là où l'on veut regarder.
  goTo: [
    body(circle(21, 27, 17), { wash: "soft", hatch: { from: 58, cross: 72 } }),
    stroke(circle(21, 27, 13.2), 1, { fill: "paper" }),
    stroke(spokes([21, 27], 13.2, 15.6, 30), 0.9),
    stroke(spokes([21, 27], 11, 15.6, 90), 1.5),
    body("M21 14.6l3.4 12.4h-6.8z", { wash: "madder", line: 1.5 }),
    body("M21 39.4l-3.4-12.4h6.8z", { hatch: { from: 0, cross: 0 }, line: 1.5 }),
    dot(21, 27, 1.6),
    body("M38 3a6 6 0 0 1 6 6c0 4.6-6 10.4-6 10.4S32 13.6 32 9a6 6 0 0 1 6-6z", {
      wash: "madder",
      hatch: { from: 44 },
      line: 1.8,
    }),
    body(circle(38, 9, 2), { line: 1.2 }),
  ],

  // Les calques : trois feuilles empilées, chacune ce qu'on montre ou non sur la carte.
  layers: [
    body(sheet(25), { wash: "soft", hatch: { from: 52, cross: 66 } }),
    body(sheet(17), { wash: "verdigris", hatch: { from: 50 } }),
    body(sheet(9), { wash: "prussian", hatch: { from: 40 } }),
    stroke("M15 17.4l9 4 9-4M19.6 15.4l9 4", 0.9, { dash: "1.2 1.6" }),
  ],

  // La récolte auto : la cellule repart d'elle-même, la flèche qui tourne, le sucre rapporté.
  autoHarvest: [
    stroke("M32.5 9.28A17 17 0 1 1 15.5 9.28", 2.6),
    stroke("M12.4 6.9L19 7.3L16 13.1", 2.4),
    body(circle(23, 26, 7.6), {
      box: [15.4, 18.4, 30.6, 33.6],
      wash: "verdigris",
      hatch: { from: 56, cross: 64 },
      stipple: 3,
    }),
    dot(23, 26, 2),
    body(star([34, 34], 4.4, 4.4, 3, 30), { wash: "gamboge", line: 1.5 }),
  ],
};

/**
 * Le nom de l'icône, qui fixe son pointillé (`seedOf`) : un dessin repris d'une rubrique garde
 * le nom de sa rubrique, pour être gravé pareil partout.
 */
export function mapGlyphName(glyph: MapGlyph): string {
  if (glyph === "world") return "rubric-ocean";
  if (glyph === "back") return "rubric-chart";
  if (glyph === "events") return "rubric-events";
  return `map-${glyph}`;
}
