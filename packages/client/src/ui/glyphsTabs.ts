/**
 * Les icônes gravées des sept onglets (ADR 0089). Chacune dit **le rôle** de l'onglet, pas son
 * nom : on la comprend sans la lire. Les formes sont sur une grille de 48 points ; la gravure
 * (ombre, lavis, hachures, pointillé) est ajoutée par `game/engrave`.
 */
import type { Layer } from "../game/engrave";
import { body, circle, dot, ellipse, laurel, star, stroke } from "../game/engrave";
import type { Tab } from "../game/tabs";

/** Le champignon-coffre des quêtes : le chapeau tacheté d'une amanite (charte, § 7). */
const SPOTS: readonly (readonly [number, number, number])[] = [
  [13, 17.4, 2.3],
  [21, 12.2, 1.9],
  [29.4, 13.4, 2.5],
  [35.6, 19.6, 2],
  [24.2, 20.4, 1.7],
  [9.4, 22.6, 1.4],
];

export const TAB_GLYPHS: Readonly<Record<Tab, readonly Layer[]>> = {
  // Votre cellule : sa membrane, son noyau, une mitochondrie, une vacuole, ses cils.
  cell: [
    stroke(
      "M6.4 19.6l-3.4-1.6M8 15.2l-2.6-2.8M11.4 11.6l-1.6-3.2M5.6 25.4l-3.6.2M6.6 30.6l-3.2 1.8",
      1.3,
    ),
    body(ellipse(24, 24, 19, 15), {
      box: [5, 9, 43, 39],
      wash: "verdigris",
      hatch: { from: 54, cross: 68 },
      stipple: 2.6,
    }),
    stroke("M9.4 21c1.6-5 7.2-8 14.6-8", 1, { dash: "1.2 2.4" }),
    body(ellipse(14.6, 29.4, 4.6, 2.6), { wash: "gamboge", line: 1.5 }),
    stroke("M11.4 29.6l1.2-1.4 1.2 1.6 1.2-1.6 1.2 1.6 1.2-1.4", 0.9),
    body(circle(34.4, 28.4, 3.2), { wash: "prussian", line: 1.3 }),
    body(circle(25, 22.6, 6.6), { wash: "madder", hatch: { from: 50, cross: 56 }, line: 1.9 }),
    dot(25, 22.6, 2.3),
    stroke(circle(25, 22.6, 4.6), 0.8, { dash: "1 1.6" }),
    stroke("M34.6 16.6h.01M37.8 22.4h.01M16.6 18.4h.01M31 34.2h.01", 2.2),
  ],

  // La carte marine pliée : le pli du milieu dans l'ombre, la route, le but, la rose des vents.
  map: [
    body("M5 11l11-4v29l-11 4z", {
      box: [5, 7, 16, 40],
      wash: "prussian",
      stipple: 1.2,
      hatch: { from: 50 },
    }),
    body("M30 11l13-4v29l-13 4z", {
      box: [30, 7, 43, 40],
      wash: "prussian",
      stipple: 1.2,
      hatch: { from: 70 },
    }),
    body("M16 7l14 4v29l-14-4z", { wash: "prussian", hatch: { from: 18, cross: 52 } }),
    stroke(
      "M6.6 21c2.4-1 4-.4 5.6.4s2.4 2.6 2.4 2.6M6.6 27c2-.8 3.4-.2 5 .6M32 24c2.4-1 4.4-.6 6.2.4M32 30.4c2.6-1 4.6-.4 6.6.6",
      1,
    ),
    stroke("M8.6 33c3-3 5-1 8-5s6-2 9-6 6-3 9-7", 1.5, { dash: "1.3 2.2" }),
    stroke("M35.2 10.2l4.2 4.2M39.4 10.2l-4.2 4.2", 2.4, { tone: "madder" }),
    stroke("M7.6 14.4c0 1.6 1 2.6 2.2 2.6s2.2-1 2.2-2.6-2.2-4.2-2.2-4.2-2.2 2.6-2.2 4.2z", 0, {
      fill: "ink",
    }),
    body(star([37, 31], 4.6, 1.2, 4), { line: 1.1 }),
    stroke("M37 26.4L38.2 31 37 31zM41.6 31l-4.6 1.2V31z", 0, { fill: "ink" }),
  ],

  // Évoluer : la pousse qui monte de sa motte, se ramifie et pointe vers le haut.
  evolve: [
    body("M9 42c2-4.6 8-7 15-7s13 2.4 15 7z", {
      box: [9, 35, 39, 42],
      wash: "moss",
      hatch: { from: 58, cross: 70 },
      stipple: 2,
    }),
    stroke("M24 37.6V9", 2.5),
    stroke("M25.6 34l1.4-1.2M25.6 30.6l1.4-1.2M25.6 27.2l1.4-1.2", 0.8),
    stroke("M24 30.4c-4-1-8-3.2-10-8.4M24 24.6c4-1 8-3.4 10-7.8", 1.9),
    stroke("M18.6 15l5.4-6.4 5.4 6.4", 2.3),
    body("M14 22.4c-5.6-.4-8.6-4-8.6-9.2 5.4 0 8.8 3.6 8.6 9.2z", {
      wash: "moss",
      hatch: { from: 30, cross: 40 },
      line: 1.7,
    }),
    body("M34 16.8c.2-5.6 3.6-8.8 9-8.8 0 5.4-3.4 8.8-9 8.8z", {
      wash: "moss",
      hatch: { from: 50, cross: 56 },
      line: 1.7,
    }),
    stroke("M13.6 21.8C11 19.6 8.8 16.8 7.4 14.6M34.6 16.2c2.4-2.4 4.8-4.8 6.8-6.6", 0.9),
    stroke("M12 43.4h24", 1.2),
    stroke("M15 41.6l-.6-2M19 40.4l-.4-2.2M30 40.4l.6-2.2M34 41.6l.8-2", 0.9),
  ],

  // Les quêtes : le champignon-coffre qu'elles rapportent, et son étiquette cochée.
  quests: [
    body("M19 25v12.4c0 2.4 2.2 4 5 4s5-1.6 5-4V25z", {
      wash: "soft",
      hatch: { from: 52, cross: 64 },
      line: 2,
    }),
    stroke("M18.2 30.6c2.2 1.8 9.4 1.8 11.6 0l-.8 2.4c-2.6 1.2-7.4 1.2-10 0z", 1.4, {
      fill: "paper",
    }),
    stroke("M13 42c4-1.8 18-1.8 22 0", 1.3),
    stroke("M15.6 41.4l-.8-2M33 41.4l.8-2", 0.9),
    body("M5 26.4c0-10.6 8.5-18.4 19-18.4s19 7.8 19 18.4c-4 1.6-11 2.4-19 2.4S9 28 5 26.4z", {
      wash: "madder",
      hatch: { from: 50, cross: 64 },
    }),
    stroke(
      "M10 27.2l1.6 1.4M15 28l1.2 1.4M20 28.6l.6 1.2M28 28.6l-.6 1.2M33 28l-1.2 1.4M38 27.2l-1.6 1.4",
      0.9,
    ),
    ...SPOTS.map(([x, y, r]) => body(circle(x, y, r), { line: 1.2 })),
    stroke("M33.6 32.2c-1.2-1.8-2.8-2.8-4.6-2.8", 1),
    body("M33 31.4l8.6 1.4-1.2 7.6-8.6-1.4z", { line: 1.4 }),
    stroke("M34.6 35.8l1.8 2 3-3.8", 2, { tone: "verdigris" }),
  ],

  // Les rivaux : vous (le rond) frappez l'ennemi (le losange, charte § 3).
  rivals: [
    stroke("M5.4 21.4l-3-1.2M5 27.6H1.8M6.4 33l-2.8 1.8", 1.3),
    body(circle(13.6, 27, 8.6), {
      box: [5, 18.4, 22.2, 35.6],
      wash: "prussian",
      hatch: { from: 46, cross: 56 },
      stipple: 3,
    }),
    dot(13.6, 27, 2.6),
    body("M36 13.6l9.4 12.8L36 39.2l-9.4-12.8z", {
      wash: "madder",
      hatch: { from: 60, cross: 70 },
    }),
    stroke("M36 13.6v25.6M26.6 26.4h18.8", 0.8),
    stroke("M45.4 26.4l2 .4M36 39.2l.4 2.2M43 18.6l1.6-1.2", 1.2),
    stroke("M21.8 24.2l7-3.2", 2.3),
    stroke("M25.6 19.6l3.4 1.4-1.4 3.2", 1.8),
    body(star([29.6, 10.4], 5.2, 2.2, 7, -80), { wash: "gamboge", line: 1.2 }),
  ],

  // Le classement : le podium, l'étoile du premier entre deux branches de laurier.
  ranking: [
    body("M4 26h12v16H4z", { wash: "soft", hatch: { from: 52 } }),
    body("M4 26l4-3h12l-4 3z", { line: 1.4 }),
    body("M33 31h10v11H33z", { wash: "soft", hatch: { from: 66 } }),
    body("M43 31l3-2.4v11.2L43 42z", { hatch: { from: 0, cross: 0 }, line: 1.6 }),
    body("M33 31l3-2.4h10L43 31z", { line: 1.4 }),
    body("M17 19h12v23H17z", { wash: "gamboge", hatch: { from: 56, cross: 66 } }),
    body("M29 19l4-3v23l-4 3z", { hatch: { from: 0, cross: 0 }, line: 1.6 }),
    body("M17 19l4-3h12l-4 3z", { line: 1.4 }),
    stroke("M2.4 42h43.2", 2),
    dot(23, 26, 1.5),
    dot(8.4, 31.6, 1.3),
    dot(11.6, 31.6, 1.3),
    dot(35.6, 35.4, 1.1),
    dot(38, 35.4, 1.1),
    dot(40.4, 35.4, 1.1),
    stroke(laurel(24, 14.6, 2.6, 10.2), 0.8, { fill: "paper" }),
    body(star([24, 9], 5.4, 2.3), { wash: "gamboge", line: 1.3 }),
  ],

  // L'alliance : la bannière sur sa hampe, deux cellules qui se tiennent.
  alliance: [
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
  ],
};
