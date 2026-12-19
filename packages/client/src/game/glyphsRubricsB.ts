/**
 * Les icônes gravées des rubriques du classement et de l'alliance (ADR 0089). Grille de 48
 * points ; la gravure est ajoutée par `game/engrave`.
 */
import type { Layer } from "./engrave";
import { body, circle, dot, ellipse, star, stroke } from "./engrave";
import type { Rubrics } from "./tabs";

/** Les rubriques de Plus, hors du concours : le classement et l'alliance (ADR 0134). */
type Part = Exclude<Rubrics["more"], "contest" | "hub">;

export const RUBRIC_GLYPHS_B: Readonly<Record<Part, readonly Layer[]>> = {
  // La puissance : des barres qui montent, et la flèche de la croissance.
  power: [
    stroke("M3 42.6h42", 1.8),
    body("M7 30h8v12.4H7z", { wash: "soft", hatch: { from: 50 } }),
    body("M19 22h8v20.4h-8z", { wash: "soft", hatch: { from: 52, cross: 64 } }),
    body("M31 13h8v29.4h-8z", { wash: "gamboge", hatch: { from: 56, cross: 70 } }),
    stroke("M5 24.4l12-9 8 4.4 13.4-12", 2),
    stroke("M33 6.8h6.2V13", 2),
  ],

  // La gazette : le journal plié, son titre gravé, ses colonnes et sa gravure.
  gazette: [
    body("M36 13.4h6.4v25.4a4 4 0 0 1-4 4", { line: 1.6 }),
    body("M6 7.6h30v31a4 4 0 0 0 4 4H10a4 4 0 0 1-4-4z", {
      wash: "soft",
      hatch: { from: 64, cross: 76 },
    }),
    body("M10 11.6h22v6H10z", { hatch: { from: 0, cross: 30 }, line: 1.4 }),
    stroke("M10 22h10M10 25.4h10M10 28.8h10M10 32.2h10M10 35.6h7M23 32.2h9M23 35.6h9M23 39h6", 1),
    body("M23 21.6h9v7.4h-9z", { box: [23, 21.6, 32, 29], stipple: 6, line: 1.2 }),
  ],

  // Votre espèce : l'ancêtre bactérie, et la cellule qu'elle est devenue.
  species: [
    body("M5 13.6a4.4 4.4 0 0 1 4.4-4.4h8.4a4.4 4.4 0 0 1 0 8.8H9.4A4.4 4.4 0 0 1 5 13.6z", {
      box: [5, 9.2, 22.2, 18],
      wash: "verdigris",
      stipple: 3,
      line: 1.8,
    }),
    stroke("M22.2 13.6c2-2 3.2 2 5.2 0s3.2 2 5 0", 1.1),
    stroke("M13 20.6c0 7 3.6 10.6 8.6 11.6", 1.6, { dash: "1.4 1.8" }),
    stroke("M18.6 34.2l3.4-1.8-1.6-3.6", 1.6),
    body(ellipse(32, 32, 12.4, 9.4), {
      box: [19.6, 22.6, 44.4, 41.4],
      wash: "verdigris",
      hatch: { from: 66, cross: 78 },
      stipple: 2.6,
    }),
    body(circle(33, 31, 4), { wash: "madder", line: 1.6 }),
    dot(33, 31, 1.5),
  ],

  // La course à l'APEX : le crâne du grand prédateur, gravé de profil.
  apex: [
    body("M8 31.2c4 3 10 4.6 18 4.4 4-.1 7-1.2 9-3l-1 5c-3 2.6-8 3.6-13 3.4-6-.2-10-2.4-13-5.4z", {
      wash: "soft",
      hatch: { from: 46, cross: 60 },
      line: 2,
    }),
    body(
      "M4.6 24c1-6 7-11 15-12 8-1 15 0 20 3 3 2 4.4 5 4 8l-1.6 3.4-4.4-.4-2.4 3.4-6 .8-6-1.2-5 1.4-6.6-.6C7.6 29.4 4.6 27.4 4.6 24z",
      { wash: "soft", hatch: { from: 52, cross: 66 } },
    ),
    stroke(ellipse(30.4, 18.6, 3.4, 2.8), 0, { fill: "ink" }),
    stroke(ellipse(18.4, 20, 4.2, 2.4), 0, { fill: "ink" }),
    dot(8.2, 21.8, 1.2),
    stroke("M9 30l1.2 2.8 1.2-2.6 1.4 3 1.2-2.8 1.4 3 1.2-2.8 1.4 3 1.2-2.8 1.4 2.8 1.2-2.6", 1),
    stroke("M14.6 14.6c3-1.4 6.6-2 10.4-1.8", 1.1),
  ],

  // Le Muséum : sa façade à fronton, ses colonnes, ses marches.
  museum: [
    body("M4 15.6L24 4.6l20 11z", { wash: "soft", hatch: { from: 42, cross: 54 } }),
    body(circle(24, 11.6, 2.2), { line: 1.1 }),
    body("M6 15.6h36v4H6z", { hatch: { from: 50 }, line: 1.6 }),
    ...[9, 17, 27, 35].map((x) =>
      body(`M${String(x)} 19.6h4v17h-4z`, {
        wash: "soft",
        hatch: { from: 50, cross: 66 },
        line: 1.5,
      }),
    ),
    stroke("M11 21.6v13M19 21.6v13M29 21.6v13M37 21.6v13", 0.8),
    body("M5 36.6h38v2.8H5z", { hatch: { from: 60 }, line: 1.5 }),
    body("M3 39.4h42v3H3z", { hatch: { from: 56, cross: 70 }, line: 1.6 }),
  ],

  // Les nouvelles de l'alliance : le cor du héraut et sa bannière.
  news: [
    body("M14.4 27.4l12 3v8.4l-6-3-6 3z", { wash: "prussian", hatch: { from: 50 }, line: 1.5 }),
    body("M5 19.6l20-6c6-2 12-6 16-10v32c-4-4-10-8-16-10L5 27.6z", {
      wash: "gamboge",
      hatch: { from: 52, cross: 70 },
    }),
    stroke("M41 3.6c2.2 0 3.4 7 3.4 16s-1.2 16-3.4 16", 1.8),
    stroke("M3 19.6v8", 2.6),
    stroke("M15 16.8v13.6M25 13.8v19.6", 0.9),
  ],

  // L'entraide : deux cellules, et la brique que l'une donne à l'autre.
  help: [
    body(circle(11.6, 33, 8), {
      box: [3.6, 25, 19.6, 41],
      wash: "prussian",
      hatch: { from: 52, cross: 62 },
      stipple: 2.6,
    }),
    body(circle(36.4, 33, 8), {
      box: [28.4, 25, 44.4, 41],
      wash: "prussian",
      hatch: { from: 76, cross: 86 },
      stipple: 2.6,
    }),
    dot(11.6, 33, 2),
    dot(36.4, 33, 2),
    stroke("M11.4 22.6c3-9.4 22.2-9.4 25.2 0", 1.8, { dash: "2 1.6" }),
    stroke("M32.4 21.4l4.2 1.6 1.4-4.4", 1.8),
    body("M18.6 9h10.8v6.4H18.6z", { wash: "madder", hatch: { from: 34 }, line: 1.7 }),
  ],

  // Les techniques de l'alliance : la fiole du laboratoire, son liquide qui bouillonne.
  techs: [
    body("M19 4.6h10v10.4l12 22c1.4 2.6-.4 5-3.4 5H10.4c-3 0-4.8-2.4-3.4-5l12-22z", {
      wash: "soft",
      hatch: { from: 58, cross: 72 },
    }),
    body("M12.6 29h22.8l4.6 8.4c.8 1.6-.4 3-2 3H10c-1.6 0-2.8-1.4-2-3z", {
      box: [8, 29, 40, 40.4],
      wash: "verdigris",
      stipple: 2.6,
      line: 1.5,
    }),
    stroke("M16.6 4.6h14.8", 2.2),
    stroke(`${circle(22, 24, 1.4)}${circle(26.4, 19.4, 1)}${circle(24, 14.6, 0.8)}`, 1),
    stroke("M14.6 33.6c2-1 4-1 6 0", 1),
  ],

  // La boutique : la balance où l'on pèse ce qu'on échange.
  shop: [
    stroke("M24 8.6v31.4", 2.4),
    body("M14 40h20v3.4H14z", { wash: "soft", hatch: { from: 50, cross: 64 }, line: 1.8 }),
    stroke("M7 13.6h34", 2.4),
    dot(24, 7.4, 2),
    stroke("M7 13.6L2.6 26M7 13.6L11.4 26M41 13.6L36.6 26M41 13.6L45.4 26", 1),
    body("M1.6 26c1.6 4.4 9.6 4.4 11.2 0z", { wash: "gamboge", hatch: { from: 30 }, line: 1.6 }),
    body("M35.2 26c1.6 4.4 9.6 4.4 11.2 0z", { wash: "gamboge", hatch: { from: 64 }, line: 1.6 }),
    body(star([7.2, 22.6], 3, 3, 3, 30), { wash: "gamboge", line: 1.2 }),
    body("M40.8 19.4l3 3.2-3 3.2-3-3.2z", { wash: "madder", line: 1.2 }),
  ],

  // La politique : l'urne où le banc élit son chef, le bulletin qui y tombe.
  politics: [
    body("M20.6 4h8.8v13.6h-8.8z", { line: 1.5 }),
    stroke("M22.6 11l2 2 3.4-4.4", 1.6, { tone: "verdigris" }),
    body("M9 22h28v20H9z", { wash: "prussian", hatch: { from: 60, cross: 72 } }),
    body("M37 22l5-4.4v20L37 42z", { hatch: { from: 0, cross: 0 }, line: 1.8 }),
    body("M9 22l5-4.4h28L37 22z", { line: 1.6 }),
    stroke("M19.6 19.8h10.8", 2.4),
    stroke("M17 28.6h12M17 32.6h12", 0.9),
  ],

  // La discussion : deux bulles de parole qui se répondent.
  chat: [
    body("M4 6h26a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H14l-6 5.4V24H4a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z", {
      wash: "prussian",
      hatch: { from: 44, cross: 54 },
    }),
    stroke("M7 12h18M7 17h12", 1.2),
    body(
      "M18 20h26a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3h-3.4v5.4l-6-5.4H18a3 3 0 0 1-3-3V23a3 3 0 0 1 3-3z",
      { wash: "verdigris", hatch: { from: 66, cross: 78 } },
    ),
    stroke("M22 26h18M22 31h11", 1.2),
  ],
};
