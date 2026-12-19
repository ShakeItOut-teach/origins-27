/**
 * Les icônes gravées des rubriques de la carte, de la cellule, des héros, des récits et du
 * concours (ADR 0089, ADR 0134). Grille de 48 points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, ellipse, spokes, star, stroke } from "./engrave";
import type { Rubrics } from "./tabs";
import { SCREEN_GLYPHS } from "./glyphsScreen";

/** Les rubriques de la carte, de la cellule, des héros, des récits, et le concours. */
type Part = Rubrics["map"] | Rubrics["cell"] | Rubrics["heroes"] | Rubrics["stories"] | "contest";

/** La carte devenue l'océan : la surface, ses vagues, et l'eau plus sombre par paliers. */
export const OCEAN_GLYPH: readonly Layer[] = [
  stroke("M4 11c4-3 8-3 12 0s8 3 12 0 8-3 12 0 4 2 4 2", 1.4),
  body("M4 18c4-3 8-3 12 0s8 3 12 0 8-3 12 0 4 2 4 2V43H4z", {
    wash: "prussian",
    hatch: { from: 40, cross: 66 },
  }),
  stroke("M8 28h8M28 33h10M12 38h12", 0.9, { dash: "1 2" }),
  body(ellipse(18, 25, 4, 2.2), { line: 1.3 }),
  dot(16.6, 25, 0.9),
];

export const RUBRIC_GLYPHS_A: Readonly<Record<Part, readonly Layer[]>> = {
  // La goutte : une goutte d'eau, et la vie qu'on y voit au microscope.
  chart: [
    body("M24 4c6 9 13 16 13 24a13 13 0 0 1-26 0c0-8 7-15 13-24z", {
      box: [11, 4, 37, 41],
      wash: "prussian",
      hatch: { from: 52, cross: 64 },
      stipple: 1.4,
    }),
    stroke("M16.4 25c0-3 1.4-6.4 3.8-9.2", 1.4),
    body(ellipse(21, 30, 3.4, 2.2), { wash: "verdigris", line: 1.3 }),
    dot(21, 30, 0.9),
    stroke("M27 23.6l4.4-2.2", 2.6),
    stroke("M31.4 21.4c1.4-.4 2 .8 3.2.2", 0.9),
    stroke("M26 34.6h.01M29.4 31h.01M17.4 35.4h.01", 1.8),
  ],

  // Les événements de la zone : une source chaude qui fume au fond de l'eau.
  events: [
    stroke("M3 42.6h42", 1.8),
    body("M17 42.4l3.4-15h7.2l3.4 15z", { wash: "soft", hatch: { from: 50, cross: 62 } }),
    stroke("M19 36h3M26 32h2.4M20.4 30.4h2", 0.9),
    body(circle(24, 20.6, 5.2), {
      box: [18.8, 15.4, 29.2, 25.8],
      wash: "gamboge",
      stipple: 3,
      line: 1.8,
    }),
    body(circle(18.6, 13, 4.2), {
      box: [14.4, 8.8, 22.8, 17.2],
      wash: "gamboge",
      stipple: 3,
      line: 1.7,
    }),
    body(circle(28.4, 8.6, 3.4), {
      box: [25, 5.2, 31.8, 12],
      wash: "gamboge",
      stipple: 3,
      line: 1.6,
    }),
    stroke("M33 20l3-1.6M34.6 25l3.4.4M13 22.6l-3 1", 1.3),
  ],

  // Le calendrier : le même dessin que son repère, dans la barre du haut (ADR 0128).
  calendar: SCREEN_GLYPHS.events,

  // La lame : le verre, son étiquette à gauche, la lamelle, et la cellule posée dessous.
  slide: [
    body("M3 15h42v18H3z", {
      box: [3, 15, 45, 33],
      wash: "prussian",
      hatch: { from: 56, cross: 74 },
    }),
    body("M6 18h11v12H6z", { line: 1.4 }),
    stroke("M8.4 22h6.4M8.4 25.6h4.6", 0.9),
    stroke("M21 17.4h20v13.2H21z", 1, { dash: "1.4 1.6" }),
    body(circle(31, 24, 4.6), { wash: "madder", line: 1.6 }),
    dot(31, 24, 1.4),
  ],

  // Les évolutions de la cellule : la cellule, et la flèche qui la fait grandir.
  cell: [
    body(ellipse(24, 31, 17, 11.4), {
      box: [7, 19.6, 41, 42.4],
      wash: "verdigris",
      hatch: { from: 60, cross: 72 },
      stipple: 2.4,
    }),
    body(circle(25, 31, 4.8), { wash: "madder", line: 1.7 }),
    dot(25, 31, 1.7),
    body("M24 2.4l7.4 8.6h-4.4v9.4h-6V11h-4.4z", {
      wash: "gamboge",
      hatch: { from: 34, cross: 44 },
      line: 2,
    }),
  ],

  // La recherche militaire : deux lances croisées derrière une cellule.
  troops: [
    stroke("M37.4 10.6L9 39M10.6 10.6L39 39", 2.2),
    body("M43 5L35 8.6l4.4 4.4z", { wash: "soft", line: 1.6 }),
    body("M5 5l8 3.6-4.4 4.4z", { wash: "soft", line: 1.6 }),
    stroke("M7 41l4-4M37 37l4 4", 3),
    body(circle(24, 26, 7.4), {
      box: [16.6, 18.6, 31.4, 33.4],
      wash: "prussian",
      hatch: { from: 52, cross: 60 },
      stipple: 3,
    }),
    dot(24, 26, 2.2),
  ],

  // Les gènes : la double hélice, ses barreaux des quatre teintes.
  genes: [
    body("M17.6 9h12.8v2.2H17.6z", { wash: "madder", line: 0.9 }),
    body("M15.6 13.4h16.8v2.2H15.6z", { wash: "prussian", line: 0.9 }),
    body("M17.6 17.8h12.8V20H17.6z", { wash: "gamboge", line: 0.9 }),
    body("M17.6 28h12.8v2.2H17.6z", { wash: "verdigris", line: 0.9 }),
    body("M15.6 32.4h16.8v2.2H15.6z", { wash: "madder", line: 0.9 }),
    body("M17.6 36.8h12.8V39H17.6z", { wash: "prussian", line: 0.9 }),
    stroke("M16 4c0 8 16 12 16 20s-16 12-16 20", 2.6),
    stroke("M32 4c0 8-16 12-16 20s16 12 16 20", 2.6),
    stroke("M33.6 8.6c-.6 2.4-2 4.4-4 6M33.6 32.6c-.6 2.4-2 4.4-4 6", 0.9),
  ],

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

  // L'équipe des héros (ADR 0139) : le bouclier qui garde, la lance qui mène l'attaque.
  team: [
    stroke("M9 39L37 9", 1.8),
    body("M33 7l7-1-1 7-4-2z", { wash: "madder", line: 1.4 }),
    body("M24 14l13 5v8c0 8-6 13-13 16-7-3-13-8-13-16v-8z", {
      wash: "prussian",
      hatch: { from: 56, cross: 70 },
    }),
    stroke("M24 19v19M16 26h16", 1.2, { dash: "1.6 1.2" }),
  ],

  // Les coffres des héros (ADR 0139) : la capsule d'œufs fermée, et ses œufs qu'on devine.
  chests: [
    body("M8 22h32v17a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3z", {
      wash: "gamboge",
      hatch: { from: 60, cross: 72 },
    }),
    body("M8 22v-4a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v4z", { wash: "madder", line: 1.5 }),
    stroke("M8 28h32", 1.3),
    body("M21 25h6v7h-6z", { wash: "soft", line: 1.3 }),
    body(ellipse(15, 35.6, 2.4, 3), { wash: "soft", line: 1 }),
    body(ellipse(33, 35.6, 2.4, 3), { wash: "soft", line: 1 }),
  ],

  // La collection des héros (ADR 0139) : les médaillons rangés, un encore à découvrir.
  collection: [
    body(circle(14, 14, 7), { wash: "verdigris", hatch: { from: 60 } }),
    body(circle(34, 14, 7), { wash: "madder", hatch: { from: 60 } }),
    body(circle(14, 34, 7), { wash: "gamboge", hatch: { from: 60 } }),
    stroke("M34 27a7 7 0 1 1 0 14a7 7 0 1 1 0-14", 1.3, { dash: "1.6 1.4" }),
  ],

  // Le stock : la caisse de bois, et ce qu'on y range.
  stock: [
    // Un grain de sucre (l'hexagone des compteurs) et une brique.
    body(star([17, 12], 5, 5, 3, 30), { wash: "gamboge", line: 1.5 }),
    body("M24 8.6h9v5.4h-9z", { wash: "madder", line: 1.4 }),
    body("M5 20h30v22H5z", { wash: "soft", hatch: { from: 56, cross: 70 } }),
    body("M35 20l6-5v22l-6 5z", { hatch: { from: 0, cross: 0 }, line: 1.8 }),
    body("M5 20l6-5h30l-6 5z", { line: 1.6 }),
    stroke("M5 27.4h30M5 34.8h30", 1.2),
    stroke("M5 20l30 22", 1.4),
    stroke("M8.4 23.6h.01M31.6 23.6h.01M8.4 38.4h.01M31.6 38.4h.01", 2),
  ],

  // Le concours : la coupe du vainqueur.
  contest: [
    stroke(
      "M14 9.4c-4.6 0-6.6 2.2-6.6 5.2s3 6.4 7.6 6.4M34 9.4c4.6 0 6.6 2.2 6.6 5.2s-3 6.4-7.6 6.4",
      2,
    ),
    body("M13.4 5h21.2v9c0 7.4-4.6 12.6-10.6 12.6S13.4 21.4 13.4 14z", {
      wash: "gamboge",
      hatch: { from: 46, cross: 58 },
    }),
    stroke("M17 8.6c0 4 .6 7.6 2.4 10.4", 1.2),
    body("M21.6 26.4h4.8v6h-4.8z", { hatch: { from: 50 }, line: 1.6 }),
    body("M17 32.4h14v4H17z", { wash: "soft", hatch: { from: 56 }, line: 1.7 }),
    body("M13 36.4h22v6H13z", { wash: "soft", hatch: { from: 58, cross: 70 } }),
    body(star([24, 14.4], 3.6, 1.5), { line: 1.1 }),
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

  // Les rapports : la lettre et son cachet de cire.
  reports: [
    body("M3.6 10.6h38.4v26.6H3.6z", { wash: "soft", hatch: { from: 58, cross: 70 } }),
    stroke("M3.6 11.2l19.2 14.6L42 11.2", 1.7),
    stroke("M3.6 36.6l14.2-12.2M42 36.6L27.8 24.4", 1),
    body(
      "M23 20.4c3.6 0 6.4 2.8 6.4 6.2 0 1.6-.6 3-1.6 4.2l1.4 3.4-3.4-1.4c-.9.4-1.8.6-2.8.6-3.6 0-6.4-2.8-6.4-6.4s2.8-6.6 6.4-6.6z",
      { wash: "madder", hatch: { from: 50, cross: 58 }, line: 1.7 },
    ),
    stroke("M20.6 24.2l5 5M25.6 24.2l-5 5", 1.5),
  ],
};
